// Settings Model for LUXE Admin Panel
const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema({
    // General Settings
    siteName: {
        type: String,
        default: 'LUXE',
        required: true,
        trim: true,
        maxlength: [50, 'Site name cannot exceed 50 characters']
    },
    siteDescription: {
        type: String,
        default: 'Premium Fashion for the Modern World',
        maxlength: [200, 'Site description cannot exceed 200 characters']
    },
    adminEmail: {
        type: String,
        required: true,
        default: 'admin@luxe.com',
        lowercase: true,
        trim: true,
        validate: {
            validator: function(v) {
                return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
            },
            message: 'Please provide a valid email address'
        }
    },
    contactEmail: {
        type: String,
        default: 'contact@luxe.com',
        lowercase: true,
        trim: true
    },
    supportEmail: {
        type: String,
        default: 'support@luxe.com',
        lowercase: true,
        trim: true
    },
    
    // Website Settings
    maintenanceMode: {
        type: Boolean,
        default: false
    },
    allowRegistration: {
        type: Boolean,
        default: true
    },
    enableNewsletter: {
        type: Boolean,
        default: true
    },
    enableContactForm: {
        type: Boolean,
        default: true
    },
    
    // SEO Settings
    seoTitle: {
        type: String,
        default: 'LUXE - Premium Fashion',
        maxlength: [60, 'SEO title cannot exceed 60 characters']
    },
    seoDescription: {
        type: String,
        default: 'Discover premium fashion collections at LUXE. Modern designs, quality materials, and exceptional style.',
        maxlength: [160, 'SEO description cannot exceed 160 characters']
    },
    seoKeywords: {
        type: String,
        default: 'luxury fashion, premium clothing, modern style, fashion brand'
    },
    
    // Social Media
    socialMedia: {
        instagram: {
            type: String,
            default: 'https://instagram.com/luxe'
        },
        facebook: {
            type: String,
            default: 'https://facebook.com/luxe'
        },
        twitter: {
            type: String,
            default: 'https://twitter.com/luxe'
        },
        pinterest: {
            type: String,
            default: 'https://pinterest.com/luxe'
        }
    },
    
    // Business Settings
    businessInfo: {
        companyName: {
            type: String,
            default: 'LUXE Fashion Inc.'
        },
        address: {
            street: {
                type: String,
                default: '123 Fashion Avenue'
            },
            city: {
                type: String,
                default: 'New York'
            },
            state: {
                type: String,
                default: 'NY'
            },
            zipCode: {
                type: String,
                default: '10001'
            },
            country: {
                type: String,
                default: 'United States'
            }
        },
        phone: {
            type: String,
            default: '+1 (555) 123-4567'
        },
        businessHours: {
            monday: { type: String, default: '9:00 AM - 6:00 PM' },
            tuesday: { type: String, default: '9:00 AM - 6:00 PM' },
            wednesday: { type: String, default: '9:00 AM - 6:00 PM' },
            thursday: { type: String, default: '9:00 AM - 6:00 PM' },
            friday: { type: String, default: '9:00 AM - 6:00 PM' },
            saturday: { type: String, default: '10:00 AM - 4:00 PM' },
            sunday: { type: String, default: 'Closed' }
        }
    },
    
    // Email Settings
    emailSettings: {
        smtpHost: {
            type: String,
            default: 'smtp.gmail.com'
        },
        smtpPort: {
            type: Number,
            default: 587
        },
        smtpUser: {
            type: String,
            default: ''
        },
        smtpPassword: {
            type: String,
            default: '',
            select: false // Don't include in queries by default
        },
        fromEmail: {
            type: String,
            default: 'LUXE Support <noreply@luxe.com>'
        }
    },
    
    // Currency & Pricing
    currency: {
        code: {
            type: String,
            default: 'USD',
            uppercase: true
        },
        symbol: {
            type: String,
            default: '$'
        },
        position: {
            type: String,
            enum: ['before', 'after'],
            default: 'before'
        }
    },
    
    // Shipping Settings
    shippingSettings: {
        freeShippingThreshold: {
            type: Number,
            default: 100
        },
        standardShippingCost: {
            type: Number,
            default: 9.99
        },
        expressShippingCost: {
            type: Number,
            default: 19.99
        }
    },
    
    // Analytics
    analytics: {
        googleAnalyticsId: {
            type: String,
            default: ''
        },
        facebookPixelId: {
            type: String,
            default: ''
        },
        enableTracking: {
            type: Boolean,
            default: false
        }
    },
    
    // Theme Settings
    theme: {
        primaryColor: {
            type: String,
            default: '#2c3e50'
        },
        secondaryColor: {
            type: String,
            default: '#e74c3c'
        },
        accentColor: {
            type: String,
            default: '#3498db'
        },
        fontFamily: {
            type: String,
            default: 'Inter, sans-serif'
        }
    },
    
    // Featured Settings
    homepage: {
        heroTitle: {
            type: String,
            default: 'Discover Premium Fashion'
        },
        heroSubtitle: {
            type: String,
            default: 'Elevate your style with our curated collections'
        },
        featuredCollections: {
            type: Number,
            default: 6,
            min: 1,
            max: 12
        }
    }
}, {
    timestamps: true
});

// Static method to get or create settings
settingsSchema.statics.getSettings = async function() {
    let settings = await this.findOne();
    if (!settings) {
        settings = await this.create({});
        console.log('✅ Default settings created');
    }
    return settings;
};

// Static method to update settings
settingsSchema.statics.updateSettings = async function(updates) {
    let settings = await this.findOne();
    if (!settings) {
        settings = await this.create(updates);
    } else {
        Object.assign(settings, updates);
        await settings.save();
    }
    console.log('✅ Settings updated');
    return settings;
};

module.exports = mongoose.model('Settings', settingsSchema);

