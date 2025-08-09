// User Model for LUXE Admin Authentication
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    email: {
        type: String,
        required: [true, 'Email is required'],
        unique: true,
        lowercase: true,
        trim: true,
        validate: {
            validator: function(v) {
                return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
            },
            message: 'Please provide a valid email address'
        }
    },
    password: {
        type: String,
        required: [true, 'Password is required'],
        minlength: [6, 'Password must be at least 6 characters long'],
        select: false // Don't include password in queries by default
    },
    name: {
        type: String,
        required: [true, 'Name is required'],
        trim: true,
        maxlength: [50, 'Name cannot exceed 50 characters']
    },
    role: {
        type: String,
        enum: ['admin', 'manager', 'editor'],
        default: 'admin'
    },
    isActive: {
        type: Boolean,
        default: true
    },
    lastLogin: {
        type: Date
    },
    loginAttempts: {
        type: Number,
        default: 0
    },
    lockUntil: {
        type: Date
    },
    avatar: {
        type: String,
        default: null
    },
    permissions: [{
        type: String,
        enum: ['collections', 'products', 'newsletter', 'messages', 'settings', 'users']
    }],
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

// Virtual for account lock status
userSchema.virtual('isLocked').get(function() {
    return !!(this.lockUntil && this.lockUntil > Date.now());
});

// Index for email lookup
userSchema.index({ email: 1 });
userSchema.index({ isActive: 1 });

// Pre-save middleware to hash password
userSchema.pre('save', async function(next) {
    // Only hash the password if it has been modified (or is new)
    if (!this.isModified('password')) return next();
    
    try {
        // Hash password with cost of 12
        const hashedPassword = await bcrypt.hash(this.password, 12);
        this.password = hashedPassword;
        next();
    } catch (error) {
        next(error);
    }
});

// Instance method to check password
userSchema.methods.comparePassword = async function(candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);
};

// Instance method to increment login attempts
userSchema.methods.incLoginAttempts = function() {
    // If we have a previous lock that has expired, restart at 1
    if (this.lockUntil && this.lockUntil < Date.now()) {
        return this.updateOne({
            $unset: {
                lockUntil: 1
            },
            $set: {
                loginAttempts: 1
            }
        });
    }
    
    const updates = { $inc: { loginAttempts: 1 } };
    
    // Lock account after 5 failed attempts for 2 hours
    if (this.loginAttempts + 1 >= 5 && !this.isLocked) {
        updates.$set = {
            lockUntil: Date.now() + (2 * 60 * 60 * 1000) // 2 hours
        };
    }
    
    return this.updateOne(updates);
};

// Instance method to reset login attempts
userSchema.methods.resetLoginAttempts = function() {
    return this.updateOne({
        $unset: {
            loginAttempts: 1,
            lockUntil: 1
        },
        $set: {
            lastLogin: Date.now()
        }
    });
};

// Static method to get reasons for authentication failure
userSchema.statics.failedLogin = {
    NOT_FOUND: 0,
    PASSWORD_INCORRECT: 1,
    MAX_ATTEMPTS: 2,
    ACCOUNT_LOCKED: 3,
    ACCOUNT_INACTIVE: 4
};

// Static method to authenticate user
userSchema.statics.getAuthenticated = async function(email, password) {
    const user = await this.findOne({ email }).select('+password');
    
    if (!user) {
        return { success: false, reason: this.failedLogin.NOT_FOUND };
    }
    
    // Check if account is active
    if (!user.isActive) {
        return { success: false, reason: this.failedLogin.ACCOUNT_INACTIVE };
    }
    
    // Check if account is locked
    if (user.isLocked) {
        return { success: false, reason: this.failedLogin.ACCOUNT_LOCKED };
    }
    
    // Test for matching password
    const isMatch = await user.comparePassword(password);
    
    if (isMatch) {
        // If there's no lock or failed attempts, just return the user
        if (!user.loginAttempts && !user.lockUntil) {
            await user.resetLoginAttempts();
            return { success: true, user };
        }
        
        // Reset attempts and return user
        await user.resetLoginAttempts();
        return { success: true, user };
    }
    
    // Password is incorrect, increment login attempts
    await user.incLoginAttempts();
    
    return { 
        success: false, 
        reason: user.isLocked ? this.failedLogin.ACCOUNT_LOCKED : this.failedLogin.PASSWORD_INCORRECT 
    };
};

// Static method to create default admin
userSchema.statics.createDefaultAdmin = async function() {
    try {
        const adminExists = await this.findOne({ role: 'admin' });
        
        if (!adminExists) {
            const defaultAdmin = new this({
                email: 'admin@luxe.com',
                password: 'admin123', // Will be hashed by pre-save middleware
                name: 'Administrator',
                role: 'admin',
                permissions: ['collections', 'products', 'newsletter', 'messages', 'settings', 'users']
            });
            
            await defaultAdmin.save();
            console.log('✅ Default admin created: admin@luxe.com / admin123');
            return defaultAdmin;
        }
        
        return adminExists;
    } catch (error) {
        console.error('❌ Error creating default admin:', error);
        throw error;
    }
};

module.exports = mongoose.model('User', userSchema);

