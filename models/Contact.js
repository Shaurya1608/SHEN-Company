// Contact Form Model for LUXE Clothing Brand
const mongoose = require('mongoose');

const contactSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Name is required'],
        trim: true,
        maxlength: [100, 'Name cannot exceed 100 characters']
    },
    email: {
        type: String,
        required: [true, 'Email is required'],
        lowercase: true,
        trim: true,
        validate: {
            validator: function(v) {
                return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
            },
            message: 'Please provide a valid email address'
        }
    },
    subject: {
        type: String,
        required: [true, 'Subject is required'],
        trim: true,
        maxlength: [200, 'Subject cannot exceed 200 characters']
    },
    message: {
        type: String,
        required: [true, 'Message is required'],
        trim: true,
        maxlength: [1000, 'Message cannot exceed 1000 characters']
    },
    category: {
        type: String,
        default: 'general',
        enum: ['general', 'order', 'returns', 'wholesale', 'press', 'partnership']
    },
    status: {
        type: String,
        default: 'unread',
        enum: ['unread', 'read', 'replied', 'archived']
    },
    priority: {
        type: String,
        default: 'normal',
        enum: ['low', 'normal', 'high', 'urgent']
    },
    repliedAt: {
        type: Date
    },
    repliedBy: {
        type: String // Admin user who replied
    }
}, {
    timestamps: true
});

// Indexes for admin dashboard
contactSchema.index({ status: 1, createdAt: -1 });
contactSchema.index({ category: 1 });
contactSchema.index({ email: 1 });

// Static method to get unread messages
contactSchema.statics.getUnread = function() {
    return this.find({ status: 'unread' }).sort({ createdAt: -1 });
};

// Static method to get messages by category
contactSchema.statics.getByCategory = function(category) {
    return this.find({ category }).sort({ createdAt: -1 });
};

// Instance method to mark as read
contactSchema.methods.markAsRead = function() {
    this.status = 'read';
    return this.save();
};

// Instance method to mark as replied
contactSchema.methods.markAsReplied = function(adminUser) {
    this.status = 'replied';
    this.repliedAt = Date.now();
    this.repliedBy = adminUser;
    return this.save();
};

module.exports = mongoose.model('Contact', contactSchema);

