// Collection Model for LUXE Clothing Brand
const mongoose = require('mongoose');

const collectionSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Collection name is required'],
        trim: true,
        maxlength: [100, 'Collection name cannot exceed 100 characters']
    },
    description: {
        type: String,
        required: [true, 'Collection description is required'],
        trim: true,
        maxlength: [500, 'Description cannot exceed 500 characters']
    },
    price: {
        type: String,
        required: [true, 'Price range is required'],
        trim: true
    },
    image: {
        type: String,
        required: [true, 'Collection image is required'],
        validate: {
            validator: function(v) {
                return /^https?:\/\/.+/.test(v);
            },
            message: 'Image must be a valid URL'
        }
    },
    category: {
        type: String,
        required: [true, 'Category is required'],
        enum: ['seasonal', 'streetwear', 'formal', 'denim', 'activewear', 'accessories'],
        lowercase: true
    },
    featured: {
        type: Boolean,
        default: false
    },
    products: [{
        name: {
            type: String,
            required: true,
            trim: true
        },
        price: {
            type: Number,
            required: true,
            min: [0, 'Price cannot be negative']
        },
        image: {
            type: String,
            required: true
        },
        sizes: [{
            type: String,
            enum: ['XS', 'S', 'M', 'L', 'XL', 'XXL']
        }],
        colors: [String],
        inStock: {
            type: Boolean,
            default: true
        }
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

// Index for better search performance
collectionSchema.index({ name: 1, category: 1 });
collectionSchema.index({ featured: 1 });

// Pre-save middleware to update the updatedAt field
collectionSchema.pre('save', function(next) {
    this.updatedAt = Date.now();
    next();
});

// Static method to get featured collections
collectionSchema.statics.getFeatured = function() {
    return this.find({ featured: true }).sort({ createdAt: -1 });
};

// Instance method to add product to collection
collectionSchema.methods.addProduct = function(productData) {
    this.products.push(productData);
    return this.save();
};

module.exports = mongoose.model('Collection', collectionSchema);

