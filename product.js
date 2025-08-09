// LUXE Product Page JavaScript
class ProductPage {
    constructor() {
        this.apiBase = 'http://localhost:5000/api';
        this.product = null;
        this.selectedOptions = {
            color: null,
            size: null,
            quantity: 1
        };
        this.cart = JSON.parse(localStorage.getItem('luxe_cart')) || [];
        this.currentImageIndex = 0;
        this.images = [];
        
        this.init();
    }

    async init() {
        // Get product ID from URL
        const urlParams = new URLSearchParams(window.location.search);
        const productId = urlParams.get('id');
        const collectionId = urlParams.get('collection');
        
        if (!productId || !collectionId) {
            this.showError('Product not found');
            return;
        }

        // Load product data
        await this.loadProduct(collectionId, productId);
        
        // Initialize components
        this.setupEventListeners();
        this.setupImageGallery();
        this.setupTabs();
        this.updateCartDisplay();
        this.setupAnimations();
        
        // Load related products
        await this.loadRelatedProducts(collectionId);
    }

    async loadProduct(collectionId, productId) {
        try {
            this.showLoading(true);
            
            // First get the collection
            const collectionResponse = await fetch(`${this.apiBase}/collections/${collectionId}`);
            const collectionData = await collectionResponse.json();
            
            if (collectionData.status !== 'success') {
                throw new Error('Collection not found');
            }
            
            const collection = collectionData.data;
            
            // Find the product within the collection
            const product = collection.products?.find(p => p._id === productId);
            
            if (!product) {
                // If not found in products array, create mock product from collection data
                this.product = {
                    _id: productId,
                    name: collection.name,
                    description: collection.description,
                    price: parseFloat(collection.price.replace(/[^0-9.]/g, '')) || 99,
                    image: collection.image,
                    category: collection.category,
                    collection: collection.name,
                    collectionId: collectionId,
                    colors: ['Black', 'White', 'Gray'],
                    sizes: ['S', 'M', 'L', 'XL'],
                    inStock: true,
                    images: [collection.image] // Use collection image as main image
                };
            } else {
                this.product = {
                    ...product,
                    collection: collection.name,
                    collectionId: collectionId,
                    category: collection.category,
                    images: product.images || [product.image || collection.image]
                };
            }
            
            this.images = this.product.images;
            this.renderProduct();
            
        } catch (error) {
            console.error('Error loading product:', error);
            this.showError('Failed to load product details');
        } finally {
            this.showLoading(false);
        }
    }

    renderProduct() {
        // Update breadcrumb
        document.getElementById('breadcrumb-collection').textContent = this.product.collection;
        document.getElementById('breadcrumb-product').textContent = this.product.name;
        
        // Update product info
        document.getElementById('product-category').textContent = this.product.category?.toUpperCase() || 'COLLECTION';
        document.getElementById('product-title').textContent = this.product.name;
        document.getElementById('product-price').textContent = `$${this.product.price.toFixed(2)}`;
        document.getElementById('product-description').textContent = this.product.description;
        document.getElementById('detailed-description').textContent = 
            this.product.detailedDescription || this.product.description + ' Experience premium quality and exceptional comfort with this carefully crafted piece from our collection.';
        
        // Update main image
        const mainImage = document.getElementById('main-product-image');
        if (mainImage && this.images[0]) {
            mainImage.src = this.images[0];
            mainImage.alt = this.product.name;
        }
        
        // Render color options
        if (this.product.colors && this.product.colors.length > 0) {
            this.renderColorOptions();
        }
        
        // Render size options
        if (this.product.sizes && this.product.sizes.length > 0) {
            this.renderSizeOptions();
        }
        
        // Setup image gallery
        this.setupImageThumbnails();
        
        // Update page title
        document.title = `${this.product.name} - LUXE`;
    }

    renderColorOptions() {
        const colorGroup = document.getElementById('color-group');
        const colorOptions = document.getElementById('color-options');
        
        if (!colorOptions) return;
        
        const colorMap = {
            'Black': '#000000',
            'White': '#FFFFFF',
            'Gray': '#808080',
            'Grey': '#808080',
            'Red': '#DC3545',
            'Blue': '#007BFF',
            'Navy': '#1B2951',
            'Green': '#28A745',
            'Brown': '#8B4513',
            'Beige': '#F5F5DC',
            'Pink': '#E91E63',
            'Purple': '#6F42C1',
            'Yellow': '#FFD700',
            'Orange': '#FF8C00'
        };
        
        colorOptions.innerHTML = '';
        
        this.product.colors.forEach(color => {
            const colorDiv = document.createElement('div');
            colorDiv.className = 'color-option';
            colorDiv.style.setProperty('--color', colorMap[color] || '#CCCCCC');
            colorDiv.title = color;
            colorDiv.addEventListener('click', () => this.selectColor(color, colorDiv));
            colorOptions.appendChild(colorDiv);
        });
        
        colorGroup.style.display = 'block';
    }

    renderSizeOptions() {
        const sizeGroup = document.getElementById('size-group');
        const sizeOptions = document.getElementById('size-options');
        
        if (!sizeOptions) return;
        
        sizeOptions.innerHTML = '';
        
        this.product.sizes.forEach(size => {
            const sizeDiv = document.createElement('div');
            sizeDiv.className = 'size-option';
            sizeDiv.textContent = size;
            sizeDiv.addEventListener('click', () => this.selectSize(size, sizeDiv));
            sizeOptions.appendChild(sizeDiv);
        });
        
        sizeGroup.style.display = 'block';
    }

    setupImageThumbnails() {
        const thumbnailWrapper = document.getElementById('thumbnail-wrapper');
        if (!thumbnailWrapper || !this.images.length) return;
        
        thumbnailWrapper.innerHTML = '';
        
        this.images.forEach((image, index) => {
            const slide = document.createElement('div');
            slide.className = 'swiper-slide';
            if (index === 0) slide.classList.add('active');
            
            const img = document.createElement('img');
            img.src = image;
            img.alt = `${this.product.name} ${index + 1}`;
            img.addEventListener('click', () => this.changeImage(index));
            
            slide.appendChild(img);
            thumbnailWrapper.appendChild(slide);
        });
        
        // Initialize thumbnail swiper if multiple images
        if (this.images.length > 1) {
            new Swiper('.thumbnail-swiper', {
                slidesPerView: 'auto',
                spaceBetween: 10,
                freeMode: true
            });
        }
    }

    changeImage(index) {
        if (index < 0 || index >= this.images.length) return;
        
        this.currentImageIndex = index;
        const mainImage = document.getElementById('main-product-image');
        
        if (mainImage) {
            mainImage.style.opacity = '0';
            setTimeout(() => {
                mainImage.src = this.images[index];
                mainImage.style.opacity = '1';
            }, 150);
        }
        
        // Update thumbnail active state
        const thumbnails = document.querySelectorAll('.thumbnail-swiper .swiper-slide');
        thumbnails.forEach((thumb, i) => {
            thumb.classList.toggle('active', i === index);
        });
    }

    selectColor(color, element) {
        // Remove active class from all color options
        document.querySelectorAll('.color-option').forEach(opt => opt.classList.remove('active'));
        
        // Add active class to selected color
        element.classList.add('active');
        this.selectedOptions.color = color;
    }

    selectSize(size, element) {
        // Remove active class from all size options
        document.querySelectorAll('.size-option').forEach(opt => opt.classList.remove('active'));
        
        // Add active class to selected size
        element.classList.add('active');
        this.selectedOptions.size = size;
    }

    setupEventListeners() {
        // Quantity controls
        window.updateQuantity = (change) => {
            const quantityInput = document.getElementById('quantity');
            const currentValue = parseInt(quantityInput.value);
            const newValue = Math.max(1, Math.min(10, currentValue + change));
            quantityInput.value = newValue;
            this.selectedOptions.quantity = newValue;
        };

        // Image navigation
        const prevBtn = document.querySelector('.prev-btn');
        const nextBtn = document.querySelector('.next-btn');
        
        if (prevBtn) {
            prevBtn.addEventListener('click', () => {
                const newIndex = this.currentImageIndex > 0 ? this.currentImageIndex - 1 : this.images.length - 1;
                this.changeImage(newIndex);
            });
        }
        
        if (nextBtn) {
            nextBtn.addEventListener('click', () => {
                const newIndex = this.currentImageIndex < this.images.length - 1 ? this.currentImageIndex + 1 : 0;
                this.changeImage(newIndex);
            });
        }

        // Image zoom
        this.setupImageZoom();

        // Wishlist toggle
        const wishlistBtn = document.querySelector('.wishlist-btn');
        if (wishlistBtn) {
            wishlistBtn.addEventListener('click', () => {
                wishlistBtn.classList.toggle('active');
                const icon = wishlistBtn.querySelector('i');
                icon.classList.toggle('far');
                icon.classList.toggle('fas');
            });
        }

        // Share button
        const shareBtn = document.querySelector('.share-btn');
        if (shareBtn) {
            shareBtn.addEventListener('click', () => {
                if (navigator.share) {
                    navigator.share({
                        title: this.product.name,
                        text: this.product.description,
                        url: window.location.href
                    });
                } else {
                    // Fallback: copy to clipboard
                    navigator.clipboard.writeText(window.location.href).then(() => {
                        this.showToast('Link copied to clipboard!');
                    });
                }
            });
        }
    }

    setupImageZoom() {
        const zoomContainer = document.querySelector('.image-zoom-container');
        const zoomLens = document.querySelector('.zoom-lens');
        const mainImage = document.getElementById('main-product-image');
        
        if (!zoomContainer || !zoomLens || !mainImage) return;
        
        zoomContainer.addEventListener('mousemove', (e) => {
            const rect = zoomContainer.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            // Position zoom lens
            const lensX = x - zoomLens.offsetWidth / 2;
            const lensY = y - zoomLens.offsetHeight / 2;
            
            zoomLens.style.left = `${Math.max(0, Math.min(lensX, rect.width - zoomLens.offsetWidth))}px`;
            zoomLens.style.top = `${Math.max(0, Math.min(lensY, rect.height - zoomLens.offsetHeight))}px`;
            
            // Scale image
            const scaleX = x / rect.width;
            const scaleY = y / rect.height;
            
            mainImage.style.transformOrigin = `${scaleX * 100}% ${scaleY * 100}%`;
        });
        
        zoomContainer.addEventListener('mouseenter', () => {
            mainImage.style.transform = 'scale(1.5)';
        });
        
        zoomContainer.addEventListener('mouseleave', () => {
            mainImage.style.transform = 'scale(1)';
        });
    }

    setupTabs() {
        const tabBtns = document.querySelectorAll('.tab-btn');
        const tabPanels = document.querySelectorAll('.tab-panel');
        
        tabBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const tabId = btn.getAttribute('data-tab');
                
                // Remove active class from all tabs and panels
                tabBtns.forEach(b => b.classList.remove('active'));
                tabPanels.forEach(p => p.classList.remove('active'));
                
                // Add active class to clicked tab and corresponding panel
                btn.classList.add('active');
                document.getElementById(`${tabId}-panel`).classList.add('active');
            });
        });
    }

    async loadRelatedProducts(collectionId) {
        try {
            const response = await fetch(`${this.apiBase}/collections?limit=4&featured=true`);
            const data = await response.json();
            
            if (data.status === 'success' && data.data.length > 0) {
                this.renderRelatedProducts(data.data.filter(c => c._id !== collectionId).slice(0, 3));
            }
        } catch (error) {
            console.error('Error loading related products:', error);
        }
    }

    renderRelatedProducts(collections) {
        const grid = document.getElementById('related-products-grid');
        if (!grid || !collections.length) return;
        
        grid.innerHTML = '';
        
        collections.forEach(collection => {
            const productCard = document.createElement('div');
            productCard.className = 'product-card';
            productCard.innerHTML = `
                <div class="product-card-image">
                    <img src="${collection.image}" alt="${collection.name}">
                </div>
                <div class="product-card-content">
                    <h3 class="product-card-title">${collection.name}</h3>
                    <div class="product-card-price">${collection.price}</div>
                </div>
            `;
            
            productCard.addEventListener('click', () => {
                window.location.href = `product.html?collection=${collection._id}&id=${collection._id}`;
            });
            
            grid.appendChild(productCard);
        });
    }

    setupAnimations() {
        // GSAP animations
        gsap.registerPlugin(ScrollTrigger);
        
        // Fade in product info
        gsap.from('.product-info > *', {
            duration: 0.8,
            y: 30,
            opacity: 0,
            stagger: 0.1,
            ease: 'power2.out'
        });
        
        // Fade in product images
        gsap.from('.product-images', {
            duration: 1,
            x: -50,
            opacity: 0,
            ease: 'power2.out'
        });
        
        // Scroll triggered animations
        gsap.from('.related-products .product-card', {
            scrollTrigger: '.related-products',
            duration: 0.6,
            y: 50,
            opacity: 0,
            stagger: 0.2,
            ease: 'power2.out'
        });
    }

    addToCart() {
        if (!this.product) return;
        
        // Validate selections
        if (this.product.colors && this.product.colors.length > 0 && !this.selectedOptions.color) {
            this.showToast('Please select a color', 'error');
            return;
        }
        
        if (this.product.sizes && this.product.sizes.length > 0 && !this.selectedOptions.size) {
            this.showToast('Please select a size', 'error');
            return;
        }
        
        const cartItem = {
            id: `${this.product._id}-${this.selectedOptions.color || 'default'}-${this.selectedOptions.size || 'default'}`,
            productId: this.product._id,
            collectionId: this.product.collectionId,
            name: this.product.name,
            price: this.product.price,
            image: this.images[0],
            color: this.selectedOptions.color,
            size: this.selectedOptions.size,
            quantity: this.selectedOptions.quantity
        };
        
        // Check if item already exists in cart
        const existingIndex = this.cart.findIndex(item => item.id === cartItem.id);
        
        if (existingIndex > -1) {
            this.cart[existingIndex].quantity += cartItem.quantity;
        } else {
            this.cart.push(cartItem);
        }
        
        // Save to localStorage
        localStorage.setItem('luxe_cart', JSON.stringify(this.cart));
        
        // Update cart display
        this.updateCartDisplay();
        
        // Show success animation
        this.showAddToCartSuccess();
        
        // Send to server (optional)
        this.syncCartWithServer();
    }

    async syncCartWithServer() {
        try {
            await fetch(`${this.apiBase}/cart`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    sessionId: this.getSessionId(),
                    items: this.cart
                })
            });
        } catch (error) {
            console.error('Error syncing cart:', error);
        }
    }

    getSessionId() {
        let sessionId = localStorage.getItem('luxe_session_id');
        if (!sessionId) {
            sessionId = 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
            localStorage.setItem('luxe_session_id', sessionId);
        }
        return sessionId;
    }

    updateCartDisplay() {
        const cartCount = document.getElementById('cart-count');
        const cartItems = document.getElementById('cart-items');
        const cartEmpty = document.getElementById('cart-empty');
        const cartSubtotal = document.getElementById('cart-subtotal');
        const cartTotal = document.getElementById('cart-total');
        
        const totalItems = this.cart.reduce((sum, item) => sum + item.quantity, 0);
        const totalPrice = this.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        
        if (cartCount) {
            cartCount.textContent = totalItems;
            cartCount.style.display = totalItems > 0 ? 'block' : 'none';
        }
        
        if (cartItems && cartEmpty) {
            if (this.cart.length === 0) {
                cartItems.style.display = 'none';
                cartEmpty.style.display = 'block';
            } else {
                cartItems.style.display = 'block';
                cartEmpty.style.display = 'none';
                
                cartItems.innerHTML = this.cart.map(item => `
                    <div class="cart-item">
                        <div class="cart-item-image">
                            <img src="${item.image}" alt="${item.name}">
                        </div>
                        <div class="cart-item-details">
                            <div class="cart-item-title">${item.name}</div>
                            <div class="cart-item-options">
                                ${item.color ? `Color: ${item.color}` : ''}
                                ${item.size ? ` | Size: ${item.size}` : ''}
                                | Qty: ${item.quantity}
                            </div>
                            <div class="cart-item-price">$${(item.price * item.quantity).toFixed(2)}</div>
                        </div>
                        <button class="cart-item-remove" onclick="productPage.removeFromCart('${item.id}')">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                `).join('');
            }
        }
        
        if (cartSubtotal) cartSubtotal.textContent = `$${totalPrice.toFixed(2)}`;
        if (cartTotal) cartTotal.textContent = `$${totalPrice.toFixed(2)}`;
    }

    removeFromCart(itemId) {
        this.cart = this.cart.filter(item => item.id !== itemId);
        localStorage.setItem('luxe_cart', JSON.stringify(this.cart));
        this.updateCartDisplay();
        this.syncCartWithServer();
    }

    showAddToCartSuccess() {
        const successAnimation = document.getElementById('success-animation');
        if (successAnimation) {
            successAnimation.classList.add('show');
            setTimeout(() => {
                successAnimation.classList.remove('show');
            }, 2000);
        }
    }

    showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        
        toast.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 15px 20px;
            border-radius: 8px;
            color: white;
            font-weight: 500;
            z-index: 10000;
            background: ${type === 'error' ? '#dc3545' : '#28a745'};
            transform: translateX(400px);
            transition: transform 0.3s ease;
        `;
        
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.style.transform = 'translateX(0)';
        }, 100);
        
        setTimeout(() => {
            toast.style.transform = 'translateX(400px)';
            setTimeout(() => {
                document.body.removeChild(toast);
            }, 300);
        }, 3000);
    }

    showLoading(show) {
        const loadingOverlay = document.getElementById('loading-overlay');
        if (loadingOverlay) {
            loadingOverlay.classList.toggle('active', show);
        }
    }

    showError(message) {
        document.body.innerHTML = `
            <div style="display: flex; align-items: center; justify-content: center; min-height: 100vh; flex-direction: column; font-family: Inter, sans-serif;">
                <h1 style="color: #dc3545; margin-bottom: 20px;">Error</h1>
                <p style="color: #666; margin-bottom: 30px;">${message}</p>
                <a href="clothing-brand.html" style="background: #1a1a1a; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px;">Return to Home</a>
            </div>
        `;
    }
}

// Global functions for HTML onclick attributes
function toggleCart() {
    const cartSidebar = document.getElementById('cart-sidebar');
    const cartOverlay = document.querySelector('.cart-overlay');
    
    if (cartSidebar && cartOverlay) {
        const isOpen = cartSidebar.classList.contains('open');
        
        cartSidebar.classList.toggle('open', !isOpen);
        cartOverlay.classList.toggle('active', !isOpen);
        
        // Prevent body scroll when cart is open
        document.body.style.overflow = isOpen ? 'auto' : 'hidden';
    }
}

function addToCart() {
    if (window.productPage) {
        window.productPage.addToCart();
    }
}

// Initialize product page
const productPage = new ProductPage();
window.productPage = productPage;

