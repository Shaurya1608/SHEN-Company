// LUXE Admin Panel JavaScript
class AdminPanel {
    constructor() {
        this.apiBase = 'http://localhost:5000/api';
        this.currentPage = 1;
        this.itemsPerPage = 6;
        this.currentFilters = {};
        this.collections = [];
        this.editingCollection = null;
        this.user = null;
        
        this.init();
    }

    async init() {
        // Check authentication first
        const isAuthenticated = await this.checkAuthentication();
        
        if (!isAuthenticated) {
            window.location.href = '/login';
            return;
        }

        this.setupEventListeners();
        this.setupNavigation();
        this.loadDashboardData();
        this.showSection('dashboard');
        this.showToast(`Welcome back, ${this.user.name}!`, 'success');
    }

    async checkAuthentication() {
        try {
            const response = await fetch(`${this.apiBase}/auth/me`, {
                credentials: 'include'
            });

            if (response.ok) {
                const data = await response.json();
                this.user = data.data;
                this.updateUserInfo();
                return true;
            } else {
                return false;
            }
        } catch (error) {
            console.error('Authentication check failed:', error);
            return false;
        }
    }

    updateUserInfo() {
        // Update user info in sidebar
        const userInfoElement = document.querySelector('.user-info span');
        if (userInfoElement && this.user) {
            userInfoElement.textContent = this.user.name;
        }
    }

    // Event Listeners Setup
    setupEventListeners() {
        // Navigation
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                const section = e.currentTarget.dataset.section;
                this.showSection(section);
            });
        });

        // Collection management
        document.getElementById('add-collection-btn').addEventListener('click', () => {
            this.showCollectionModal();
        });

        document.getElementById('collection-form').addEventListener('submit', (e) => {
            this.handleCollectionSubmit(e);
        });

        // Modal controls
        document.querySelectorAll('.modal-close, .modal-cancel').forEach(btn => {
            btn.addEventListener('click', () => {
                this.hideModal();
            });
        });

        // Filters
        document.getElementById('category-filter').addEventListener('change', (e) => {
            this.currentFilters.category = e.target.value;
            this.loadCollections();
        });

        document.getElementById('featured-filter').addEventListener('change', (e) => {
            this.currentFilters.featured = e.target.value;
            this.loadCollections();
        });

        document.getElementById('search-collections').addEventListener('input', (e) => {
            this.currentFilters.search = e.target.value;
            this.debounce(() => this.loadCollections(), 300)();
        });

        // Quick actions
        document.querySelectorAll('.action-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const action = e.currentTarget.dataset.action;
                this.handleQuickAction(action);
            });
        });

        // Global search
        document.getElementById('global-search').addEventListener('input', (e) => {
            this.handleGlobalSearch(e.target.value);
        });

        // Window click for modal
        window.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                this.hideModal();
            }
        });

        // Logout functionality
        document.querySelector('.logout-btn').addEventListener('click', () => {
            this.handleLogout();
        });

        // Image upload functionality
        this.setupImageUpload();
        
        // Settings functionality
        this.setupSettingsEventListeners();
    }

    setupSettingsEventListeners() {
        // Settings form submission
        const settingsForm = document.getElementById('settingsForm');
        if (settingsForm) {
            settingsForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                
                const formData = new FormData(settingsForm);
                const settings = {};
                
                // Convert FormData to object
                for (let [key, value] of formData.entries()) {
                    if (key.includes('.')) {
                        // Handle nested properties like businessInfo.companyName
                        const keys = key.split('.');
                        let obj = settings;
                        for (let i = 0; i < keys.length - 1; i++) {
                            if (!obj[keys[i]]) obj[keys[i]] = {};
                            obj = obj[keys[i]];
                        }
                        obj[keys[keys.length - 1]] = value;
                    } else {
                        settings[key] = value;
                    }
                }
                
                // Handle checkboxes
                settings.enableNewsletter = document.getElementById('enableNewsletter').checked;
                settings.enableContactForm = document.getElementById('enableContactForm').checked;
                
                await this.saveSettings(settings);
            });
        }
        
        // Reset settings button
        const resetBtn = document.getElementById('resetSettings');
        if (resetBtn) {
            resetBtn.addEventListener('click', async () => {
                if (confirm('Are you sure you want to reset all settings to defaults?')) {
                    await this.resetSettings();
                }
            });
        }
        
        // Load settings button
        const loadBtn = document.getElementById('loadSettings');
        if (loadBtn) {
            loadBtn.addEventListener('click', () => {
                this.loadSettings();
                this.showToast('Settings reloaded', 'info');
            });
        }
        
        // Settings tabs
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const tabName = e.target.dataset.tab;
                this.switchSettingsTab(tabName);
            });
        });
    }

    switchSettingsTab(tabName) {
        // Remove active class from all tabs and content
        document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
        
        // Add active class to selected tab and content
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
        document.getElementById(`${tabName}-tab`).classList.add('active');
    }

    setupImageUpload() {
        const imageUpload = document.getElementById('image-upload');
        const uploadBtn = document.querySelector('.upload-btn');
        const uploadPreview = document.getElementById('upload-preview');
        const previewImage = document.getElementById('preview-image');
        const collectionImageInput = document.getElementById('collection-image');

        if (imageUpload) {
            imageUpload.addEventListener('change', async (e) => {
                const file = e.target.files[0];
                if (file) {
                    await this.handleImageUpload(file);
                }
            });
        }

        // Drag and drop functionality
        if (uploadBtn) {
            uploadBtn.addEventListener('dragover', (e) => {
                e.preventDefault();
                uploadBtn.classList.add('drag-over');
            });

            uploadBtn.addEventListener('dragleave', () => {
                uploadBtn.classList.remove('drag-over');
            });

            uploadBtn.addEventListener('drop', async (e) => {
                e.preventDefault();
                uploadBtn.classList.remove('drag-over');
                
                const files = Array.from(e.dataTransfer.files);
                const imageFiles = files.filter(file => file.type.startsWith('image/'));
                
                if (imageFiles.length > 0) {
                    await this.handleImageUpload(imageFiles[0]);
                }
            });
        }
    }

    async handleImageUpload(file) {
        try {
            // Validate file
            if (!file.type.startsWith('image/')) {
                this.showToast('Please select an image file', 'error');
                return;
            }

            if (file.size > 5 * 1024 * 1024) { // 5MB
                this.showToast('Image must be smaller than 5MB', 'error');
                return;
            }

            // Show preview
            this.showImagePreview(file);

            // Upload to server
            const formData = new FormData();
            formData.append('image', file);
            formData.append('uploadType', 'collections');

            const response = await fetch(`${this.apiBase}/upload/single`, {
                method: 'POST',
                credentials: 'include',
                body: formData
            });

            const result = await response.json();

            if (result.status === 'success') {
                // Update the image URL input
                const collectionImageInput = document.getElementById('collection-image');
                if (collectionImageInput) {
                    collectionImageInput.value = result.data.url;
                }

                this.showToast('Image uploaded successfully!', 'success');
            } else {
                this.showToast(result.message || 'Failed to upload image', 'error');
            }

        } catch (error) {
            console.error('Image upload error:', error);
            this.showToast('Failed to upload image', 'error');
        }
    }

    showImagePreview(file) {
        const uploadPreview = document.getElementById('upload-preview');
        const previewImage = document.getElementById('preview-image');

        if (uploadPreview && previewImage) {
            const reader = new FileReader();
            reader.onload = (e) => {
                previewImage.src = e.target.result;
                uploadPreview.style.display = 'block';
            };
            reader.readAsDataURL(file);
        }
    }

    removeImagePreview() {
        const uploadPreview = document.getElementById('upload-preview');
        const imageUpload = document.getElementById('image-upload');
        const collectionImageInput = document.getElementById('collection-image');

        if (uploadPreview) {
            uploadPreview.style.display = 'none';
        }
        if (imageUpload) {
            imageUpload.value = '';
        }
        if (collectionImageInput) {
            collectionImageInput.value = '';
        }
    }

    async handleLogout() {
        if (!confirm('Are you sure you want to logout?')) {
            return;
        }

        try {
            const response = await fetch(`${this.apiBase}/auth/logout`, {
                method: 'POST',
                credentials: 'include'
            });

            // Redirect to login regardless of response
            localStorage.removeItem('luxe_user');
            window.location.href = '/login';
        } catch (error) {
            console.error('Logout error:', error);
            // Still redirect on error
            window.location.href = '/login';
        }
    }

    setupNavigation() {
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                // Remove active class from all items
                document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
                // Add active class to clicked item
                e.currentTarget.classList.add('active');
                
                // Update page title
                const section = e.currentTarget.dataset.section;
                this.updatePageTitle(section);
            });
        });
    }

    // Navigation and UI
    showSection(sectionName) {
        // Hide all sections
        document.querySelectorAll('.content-section').forEach(section => {
            section.classList.remove('active');
        });
        
        // Show target section
        const targetSection = document.getElementById(`${sectionName}-section`);
        if (targetSection) {
            targetSection.classList.add('active');
        }

        // Update navigation
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });
        
        const navItem = document.querySelector(`[data-section="${sectionName}"]`);
        if (navItem) {
            navItem.classList.add('active');
        }

        // Load section-specific data
        this.loadSectionData(sectionName);
        this.updatePageTitle(sectionName);
    }

    updatePageTitle(section) {
        const titles = {
            dashboard: { title: 'Dashboard', subtitle: 'Welcome to LUXE Admin Panel' },
            collections: { title: 'Collections', subtitle: 'Manage your clothing collections' },
            products: { title: 'Products', subtitle: 'Manage products within collections' },
            newsletter: { title: 'Newsletter', subtitle: 'Manage email subscriptions' },
            messages: { title: 'Messages', subtitle: 'Review customer inquiries' },
            settings: { title: 'Settings', subtitle: 'Configure your admin panel' }
        };

        const pageData = titles[section] || { title: 'Admin Panel', subtitle: 'Manage your store' };
        
        document.getElementById('page-title').textContent = pageData.title;
        document.getElementById('page-subtitle').textContent = pageData.subtitle;
    }

    loadSectionData(section) {
        switch (section) {
            case 'dashboard':
                this.loadDashboardData();
                break;
            case 'collections':
                this.loadCollections();
                break;
            case 'newsletter':
                this.loadNewsletterData();
                break;
            case 'messages':
                this.loadMessagesData();
                break;
            case 'products':
                this.loadProductsData();
                break;
            case 'settings':
                this.loadSettingsData();
                break;
        }
    }

    // Dashboard Data Loading
    async loadDashboardData() {
        try {
            this.showLoading();
            
            // Load collections for stats
            const collectionsResponse = await fetch(`${this.apiBase}/collections`, {
                credentials: 'include'
            });
            const collectionsData = await collectionsResponse.json();
            
            let totalProducts = 0;
            if (collectionsData.data) {
                totalProducts = collectionsData.data.reduce((sum, collection) => {
                    return sum + (collection.products ? collection.products.length : 0);
                }, 0);
            }
            
            // Update stats
            document.getElementById('collections-count').textContent = collectionsData.data ? collectionsData.data.length : '0';
            document.getElementById('products-count').textContent = totalProducts;
            document.getElementById('subscribers-count').textContent = '---'; // Would need newsletter endpoint
            document.getElementById('messages-count').textContent = '---'; // Would need messages endpoint
            
            // Load recent activity
            this.loadRecentActivity();
            
            this.hideLoading();
        } catch (error) {
            console.error('Error loading dashboard data:', error);
            this.showToast('Failed to load dashboard data', 'error');
            this.hideLoading();
        }
    }

    loadRecentActivity() {
        const activityList = document.getElementById('activity-list');
        const activities = [
            {
                icon: 'fas fa-plus',
                title: 'New Collection Added',
                description: 'Spring Essentials collection was created',
                time: '2 hours ago'
            },
            {
                icon: 'fas fa-edit',
                title: 'Collection Updated',
                description: 'Urban Streetwear collection was modified',
                time: '4 hours ago'
            },
            {
                icon: 'fas fa-user',
                title: 'New Subscriber',
                description: 'Someone subscribed to newsletter',
                time: '6 hours ago'
            }
        ];

        activityList.innerHTML = activities.map(activity => `
            <div class="activity-item">
                <div class="activity-icon">
                    <i class="${activity.icon}"></i>
                </div>
                <div class="activity-info">
                    <h4>${activity.title}</h4>
                    <p>${activity.description} • ${activity.time}</p>
                </div>
            </div>
        `).join('');
    }

    // Collections Management
    async loadCollections() {
        try {
            this.showLoading();
            
            const params = new URLSearchParams({
                page: this.currentPage,
                limit: this.itemsPerPage,
                ...this.currentFilters
            });
            
            const response = await fetch(`${this.apiBase}/collections?${params}`, {
                credentials: 'include'
            });
            const data = await response.json();
            
            this.collections = data.data || [];
            this.renderCollections(this.collections);
            
            if (data.pagination) {
                this.renderPagination(data.pagination);
            }
            
            this.hideLoading();
        } catch (error) {
            console.error('Error loading collections:', error);
            this.showToast('Failed to load collections', 'error');
            this.hideLoading();
        }
    }

    renderCollections(collections) {
        const grid = document.getElementById('collections-grid');
        
        if (!collections || collections.length === 0) {
            grid.innerHTML = `
                <div style="grid-column: 1 / -1; text-align: center; padding: 2rem; color: #64748b;">
                    <i class="fas fa-tshirt" style="font-size: 3rem; margin-bottom: 1rem; opacity: 0.5;"></i>
                    <p>No collections found. Create your first collection!</p>
                </div>
            `;
            return;
        }
        
        grid.innerHTML = collections.map(collection => `
            <div class="collection-card" data-id="${collection._id || collection.id}">
                <div class="collection-image" style="background-image: url('${collection.image}')">
                    ${collection.featured ? '<div class="collection-badge">Featured</div>' : ''}
                </div>
                <div class="collection-info">
                    <h3>${collection.name}</h3>
                    <p>${collection.description}</p>
                    <div class="collection-meta">
                        <span class="collection-price">${collection.price}</span>
                        <span class="collection-category">${collection.category}</span>
                    </div>
                    <div class="collection-actions">
                        <button class="action-icon view" onclick="adminPanel.viewCollection('${collection._id || collection.id}')" title="View Details">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="action-icon edit" onclick="adminPanel.editCollection('${collection._id || collection.id}')" title="Edit Collection">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="action-icon delete" onclick="adminPanel.deleteCollection('${collection._id || collection.id}')" title="Delete Collection">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            </div>
        `).join('');
    }

    renderPagination(pagination) {
        const container = document.getElementById('collections-pagination');
        
        const buttons = [];
        
        // Previous button
        buttons.push(`
            <button ${!pagination.hasPrev ? 'disabled' : ''} onclick="adminPanel.goToPage(${pagination.currentPage - 1})">
                <i class="fas fa-chevron-left"></i>
            </button>
        `);
        
        // Page numbers
        for (let i = 1; i <= pagination.totalPages; i++) {
            buttons.push(`
                <button class="${i === pagination.currentPage ? 'active' : ''}" onclick="adminPanel.goToPage(${i})">
                    ${i}
                </button>
            `);
        }
        
        // Next button
        buttons.push(`
            <button ${!pagination.hasNext ? 'disabled' : ''} onclick="adminPanel.goToPage(${pagination.currentPage + 1})">
                <i class="fas fa-chevron-right"></i>
            </button>
        `);
        
        container.innerHTML = buttons.join('');
    }

    goToPage(page) {
        this.currentPage = page;
        this.loadCollections();
    }

    // Collection CRUD Operations
    showCollectionModal(collection = null) {
        this.editingCollection = collection;
        const modal = document.getElementById('collection-modal');
        const form = document.getElementById('collection-form');
        const title = document.getElementById('modal-title');
        
        if (collection) {
            title.textContent = 'Edit Collection';
            this.populateCollectionForm(collection);
        } else {
            title.textContent = 'Add New Collection';
            form.reset();
        }
        
        modal.classList.add('active');
    }

    populateCollectionForm(collection) {
        document.getElementById('collection-name').value = collection.name;
        document.getElementById('collection-description').value = collection.description;
        document.getElementById('collection-price').value = collection.price;
        document.getElementById('collection-category').value = collection.category;
        document.getElementById('collection-featured').value = collection.featured.toString();
        document.getElementById('collection-image').value = collection.image;
    }

    async handleCollectionSubmit(e) {
        e.preventDefault();
        
        const formData = new FormData(e.target);
        const data = {
            name: formData.get('name'),
            description: formData.get('description'),
            price: formData.get('price'),
            category: formData.get('category'),
            featured: formData.get('featured') === 'true',
            image: formData.get('image')
        };
        
        try {
            this.showLoading();
            
            let response;
            if (this.editingCollection) {
                response = await fetch(`${this.apiBase}/collections/${this.editingCollection._id || this.editingCollection.id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'include',
                    body: JSON.stringify(data)
                });
            } else {
                response = await fetch(`${this.apiBase}/collections`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'include',
                    body: JSON.stringify(data)
                });
            }
            
            const result = await response.json();
            
            if (result.status === 'success') {
                this.showToast(result.message, 'success');
                this.hideModal();
                this.loadCollections();
                this.loadDashboardData(); // Refresh stats
            } else {
                this.showToast(result.message, 'error');
            }
            
            this.hideLoading();
        } catch (error) {
            console.error('Error saving collection:', error);
            this.showToast('Failed to save collection', 'error');
            this.hideLoading();
        }
    }

    async viewCollection(id) {
        try {
            const response = await fetch(`${this.apiBase}/collections/${id}`, {
                credentials: 'include'
            });
            const data = await response.json();
            
            if (data.status === 'success') {
                const collection = data.data;
                alert(`Collection: ${collection.name}\nCategory: ${collection.category}\nProducts: ${collection.products ? collection.products.length : 0}\nFeatured: ${collection.featured ? 'Yes' : 'No'}`);
            }
        } catch (error) {
            console.error('Error viewing collection:', error);
            this.showToast('Failed to load collection details', 'error');
        }
    }

    async editCollection(id) {
        try {
            const response = await fetch(`${this.apiBase}/collections/${id}`, {
                credentials: 'include'
            });
            const data = await response.json();
            
            if (data.status === 'success') {
                this.showCollectionModal(data.data);
            }
        } catch (error) {
            console.error('Error loading collection for edit:', error);
            this.showToast('Failed to load collection for editing', 'error');
        }
    }

    async deleteCollection(id) {
        if (!confirm('Are you sure you want to delete this collection? This action cannot be undone.')) {
            return;
        }
        
        try {
            this.showLoading();
            
            const response = await fetch(`${this.apiBase}/collections/${id}`, {
                method: 'DELETE',
                credentials: 'include'
            });
            
            const result = await response.json();
            
            if (result.status === 'success') {
                this.showToast('Collection deleted successfully', 'success');
                this.loadCollections();
                this.loadDashboardData(); // Refresh stats
            } else {
                this.showToast(result.message, 'error');
            }
            
            this.hideLoading();
        } catch (error) {
            console.error('Error deleting collection:', error);
            this.showToast('Failed to delete collection', 'error');
            this.hideLoading();
        }
    }

    // Other section data loading (stubs for now)
    loadNewsletterData() {
        const container = document.getElementById('subscribers-table');
        container.innerHTML = `
            <div style="text-align: center; padding: 2rem; color: #64748b;">
                <i class="fas fa-envelope" style="font-size: 3rem; margin-bottom: 1rem; opacity: 0.5;"></i>
                <p>Newsletter management will be implemented with backend integration.</p>
            </div>
        `;
    }

    loadMessagesData() {
        const container = document.getElementById('messages-container');
        container.innerHTML = `
            <div style="text-align: center; padding: 2rem; color: #64748b;">
                <i class="fas fa-comments" style="font-size: 3rem; margin-bottom: 1rem; opacity: 0.5;"></i>
                <p>Contact messages management will be implemented with backend integration.</p>
            </div>
        `;
    }

    loadProductsData() {
        const container = document.getElementById('products-container');
        container.innerHTML = `
            <div style="text-align: center; padding: 2rem; color: #64748b;">
                <i class="fas fa-box" style="font-size: 3rem; margin-bottom: 1rem; opacity: 0.5;"></i>
                <p>Products management interface coming soon.</p>
            </div>
        `;
    }

    loadSettingsData() {
        // Load existing settings first
        this.loadSettings();
        
        // Update database status
        fetch(`${this.apiBase}/health`)
            .then(response => response.json())
            .then(data => {
                document.getElementById('db-status').textContent = 'Connected';
                document.getElementById('db-status').style.color = '#10b981';
            })
            .catch(() => {
                document.getElementById('db-status').textContent = 'Disconnected';
                document.getElementById('db-status').style.color = '#ef4444';
            });
            
        // Update collections count
        fetch(`${this.apiBase}/collections`)
            .then(response => response.json())
            .then(data => {
                document.getElementById('db-collections-count').textContent = data.data ? data.data.length : '0';
            })
            .catch(() => {
                document.getElementById('db-collections-count').textContent = 'Error';
            });

        // Update contact messages count
        fetch(`${this.apiBase}/contact/count`)
            .then(response => response.json())
            .then(data => {
                document.getElementById('db-contacts-count').textContent = data.count || '0';
            })
            .catch(() => {
                document.getElementById('db-contacts-count').textContent = 'Error';
            });

        // Update newsletter subscribers count
        fetch(`${this.apiBase}/newsletter/count`)
            .then(response => response.json())
            .then(data => {
                document.getElementById('db-newsletter-count').textContent = data.count || '0';
            })
            .catch(() => {
                document.getElementById('db-newsletter-count').textContent = 'Error';
            });
    }

    // Settings Management
    async loadSettings() {
        try {
            const response = await fetch(`${this.apiBase}/settings`, {
                credentials: 'include'
            });
            
            if (response.ok) {
                const data = await response.json();
                this.populateSettingsForm(data.data);
            } else {
                this.showToast('Failed to load settings', 'error');
            }
        } catch (error) {
            console.error('Error loading settings:', error);
            this.showToast('Error loading settings', 'error');
        }
    }

    populateSettingsForm(settings) {
        // General settings
        if (settings.siteName) document.getElementById('siteName').value = settings.siteName;
        if (settings.adminEmail) document.getElementById('adminEmail').value = settings.adminEmail;
        if (settings.siteDescription) document.getElementById('siteDescription').value = settings.siteDescription;
        
        // Contact information
        if (settings.contactEmail) document.getElementById('contactEmail').value = settings.contactEmail;
        if (settings.supportEmail) document.getElementById('supportEmail').value = settings.supportEmail;
        
        // Features
        if (settings.enableNewsletter !== undefined) document.getElementById('enableNewsletter').checked = settings.enableNewsletter;
        if (settings.enableContactForm !== undefined) document.getElementById('enableContactForm').checked = settings.enableContactForm;
        
        // Business info
        if (settings.businessInfo?.companyName) document.getElementById('companyName').value = settings.businessInfo.companyName;
        if (settings.businessInfo?.phone) document.getElementById('businessPhone').value = settings.businessInfo.phone;
        if (settings.businessInfo?.address?.street) {
            document.getElementById('addressStreet').value = settings.businessInfo.address.street;
        }
        
        // Currency - handle nested object properly
        if (settings.currency?.code) document.getElementById('currencyCode').value = settings.currency.code;
        if (settings.currency?.symbol) document.getElementById('currencySymbol').value = settings.currency.symbol;
    }

    async saveSettings(formData) {
        try {
            const response = await fetch(`${this.apiBase}/settings`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'include',
                body: JSON.stringify(formData)
            });
            
            if (response.ok) {
                const data = await response.json();
                this.showToast('Settings saved successfully!', 'success');
                
                // Update the site name in the admin panel immediately
                if (formData.siteName) {
                    document.querySelector('.admin-brand h1').textContent = formData.siteName;
                }
                
                return data;
            } else {
                this.showToast('Failed to save settings', 'error');
                return null;
            }
        } catch (error) {
            console.error('Error saving settings:', error);
            this.showToast('Error saving settings', 'error');
            return null;
        }
    }

    async resetSettings() {
        try {
            const response = await fetch(`${this.apiBase}/settings/reset`, {
                method: 'POST',
                credentials: 'include'
            });
            
            if (response.ok) {
                this.showToast('Settings reset to defaults', 'success');
                this.loadSettings(); // Reload the form
            } else {
                this.showToast('Failed to reset settings', 'error');
            }
        } catch (error) {
            console.error('Error resetting settings:', error);
            this.showToast('Error resetting settings', 'error');
        }
    }

    // Quick Actions
    handleQuickAction(action) {
        switch (action) {
            case 'new-collection':
                this.showSection('collections');
                setTimeout(() => this.showCollectionModal(), 300);
                break;
            case 'view-messages':
                this.showSection('messages');
                break;
            case 'export-data':
                this.exportData();
                break;
        }
    }

    exportData() {
        this.showToast('Export functionality will be implemented soon', 'info');
    }

    handleGlobalSearch(query) {
        if (query.length > 2) {
            // Implement global search across all sections
            console.log('Searching for:', query);
        }
    }

    // Utility Functions
    hideModal() {
        document.querySelectorAll('.modal').forEach(modal => {
            modal.classList.remove('active');
        });
        this.editingCollection = null;
    }

    showLoading() {
        document.getElementById('loading-spinner').classList.add('active');
    }

    hideLoading() {
        document.getElementById('loading-spinner').classList.remove('active');
    }

    showToast(message, type = 'success') {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        const icons = {
            success: 'fas fa-check-circle',
            error: 'fas fa-exclamation-circle',
            warning: 'fas fa-exclamation-triangle',
            info: 'fas fa-info-circle'
        };
        
        toast.innerHTML = `
            <i class="${icons[type] || icons.success}"></i>
            <span>${message}</span>
        `;
        
        container.appendChild(toast);
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            toast.style.animation = 'toastSlideOut 0.3s ease forwards';
            setTimeout(() => {
                if (container.contains(toast)) {
                    container.removeChild(toast);
                }
            }, 300);
        }, 5000);
    }

    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }
}

// CSS for toast slide out animation
const toastStyles = `
@keyframes toastSlideOut {
    from { opacity: 1; transform: translateX(0); }
    to { opacity: 0; transform: translateX(100%); }
}
`;

const style = document.createElement('style');
style.textContent = toastStyles;
document.head.appendChild(style);

// Initialize Admin Panel
const adminPanel = new AdminPanel();

// Global functions for HTML onclick attributes
function removeImagePreview() {
    adminPanel.removeImagePreview();
}

// Make adminPanel globally accessible for onclick handlers
window.adminPanel = adminPanel;
