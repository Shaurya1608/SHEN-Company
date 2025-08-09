// Newsletter Subscription Model for LUXE Clothing Brand
const mongoose = require('mongoose');

const newsletterSchema = new mongoose.Schema({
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
    isActive: {
        type: Boolean,
        default: true
    },
    subscribedAt: {
        type: Date,
        default: Date.now
    },
    source: {
        type: String,
        default: 'website',
        enum: ['website', 'social', 'popup', 'checkout']
    },
    preferences: {
        newCollections: {
            type: Boolean,
            default: true
        },
        sales: {
            type: Boolean,
            default: true
        },
        styleGuides: {
            type: Boolean,
            default: false
        }
    }
}, {
    timestamps: true
});

// Index for email lookup
newsletterSchema.index({ email: 1 });
newsletterSchema.index({ isActive: 1 });

// Static method to get active subscribers
newsletterSchema.statics.getActiveSubscribers = function() {
    return this.find({ isActive: true }).sort({ subscribedAt: -1 });
};

// Instance method to unsubscribe
newsletterSchema.methods.unsubscribe = function() {
    this.isActive = false;
    return this.save();
};

module.exports = mongoose.model('Newsletter', newsletterSchema);

