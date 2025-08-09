// Shopping Cart Model for LUXE Clothing Brand
const mongoose = require('mongoose');

const cartItemSchema = new mongoose.Schema({
    productId: {
        type: String,
        required: true
    },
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
    size: {
        type: String,
        enum: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
        default: 'M'
    },
    color: {
        type: String,
        default: 'Default'
    },
    quantity: {
        type: Number,
        required: true,
        min: [1, 'Quantity must be at least 1'],
        max: [10, 'Maximum 10 items per product']
    },
    subtotal: {
        type: Number,
        required: true
    }
});

const cartSchema = new mongoose.Schema({
    sessionId: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
    items: [cartItemSchema],
    totalItems: {
        type: Number,
        default: 0
    },
    totalPrice: {
        type: Number,
        default: 0
    },
    currency: {
        type: String,
        default: 'USD'
    },
    status: {
        type: String,
        default: 'active',
        enum: ['active', 'checkout', 'completed', 'abandoned']
    },
    expiresAt: {
        type: Date,
        default: Date.now,
        expires: 2592000 // 30 days in seconds
    }
}, {
    timestamps: true
});

// Calculate totals before saving
cartSchema.pre('save', function(next) {
    this.totalItems = this.items.reduce((sum, item) => sum + item.quantity, 0);
    this.totalPrice = this.items.reduce((sum, item) => sum + item.subtotal, 0);
    next();
});

// Static method to find or create cart
cartSchema.statics.findOrCreate = async function(sessionId) {
    let cart = await this.findOne({ sessionId, status: 'active' });
    if (!cart) {
        cart = new this({ sessionId });
        await cart.save();
    }
    return cart;
};

// Instance method to add item
cartSchema.methods.addItem = function(itemData) {
    const existingItem = this.items.find(item => 
        item.productId === itemData.productId && 
        item.size === itemData.size && 
        item.color === itemData.color
    );

    if (existingItem) {
        existingItem.quantity += itemData.quantity;
        existingItem.subtotal = existingItem.price * existingItem.quantity;
    } else {
        const newItem = {
            ...itemData,
            subtotal: itemData.price * itemData.quantity
        };
        this.items.push(newItem);
    }

    this.expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // Reset expiry
    return this.save();
};

// Instance method to remove item
cartSchema.methods.removeItem = function(itemId) {
    this.items = this.items.filter(item => item._id.toString() !== itemId);
    return this.save();
};

// Instance method to update quantity
cartSchema.methods.updateQuantity = function(itemId, quantity) {
    const item = this.items.find(item => item._id.toString() === itemId);
    if (item) {
        item.quantity = quantity;
        item.subtotal = item.price * quantity;
    }
    return this.save();
};

// Instance method to clear cart
cartSchema.methods.clear = function() {
    this.items = [];
    return this.save();
};

// Index for cleanup of expired carts
cartSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('Cart', cartSchema);

