// --- GLOBAL SETUP ---
let currentUserId = null;
let isAuthReady = false;
let confirmAction = () => {}; // Action to run when confirmation modal confirms
let useLocalStorage = true; // Flag to use localStorage instead of Firebase

const cartState = {
    items: [],
    total: 0.00,
    count: 0,
};

// Mock Product Data
const products = [
    { id: 'shoe-1', name: 'AirStride Racer', description: 'Ultra-lightweight performance shoe.', price: 169.99, imageUrl: 'https://ferracinishoes.com.au/cdn/shop/files/VOLTKNITMARINHO-D.jpg?v=1746509298&width=1000', category: 'Running' },
    { id: 'shoe-2', name: 'AeroMax Trainer', description: 'Maximum cushion and stability for gym.', price: 185.50, imageUrl: 'https://cdn.media.amplience.net/i/scvl/127483_315406_1?fmt=auto', category: 'Training' },
    { id: 'shoe-3', name: 'Stride Classic 99', description: 'Premium leather casual sneaker.', price: 110.00, imageUrl: 'https://stridesfootwear.co.uk/cdn/shop/files/Strides-027.jpg?v=1737903406&width=990', category: 'Casual' },
    { id: 'shoe-4', name: 'Trail Blazer X', description: 'Rugged, all-weather hiking boot.', price: 145.99, imageUrl: 'https://trbzr.com/cdn/shop/products/120363-480-m-cascadia-16-womens-trail-running-shoe_550x@3x.jpg?v=1667630149', category: 'Hiking' },
    { id: 'shoe-5', name: 'Volt Slip-On', description: 'Easy on-off, breathable mesh.', price: 75.00, imageUrl: 'https://images.puma.com/image/upload/f_auto,q_auto,b_rgb:fafafa,w_750,h_750/global/310888/01/fnd/IND/fmt/png/Softride-Pro-Echo-Men', category: 'Casual' },
    { id: 'shoe-6', name: 'Elite Court 3', description: 'High-top design for ankle support.', price: 139.00, imageUrl: 'https://res.cloudinary.com/dbepcxgu9/image/upload/v1723981946/products/adidas-jeddens_WldXiY.webp', category: 'Basketball' },
    { id: 'shoe-7', name: 'Urban Loafer', description: 'Sleek, modern comfort for the city.', price: 195.00, imageUrl: 'https://th.bing.com/th/id/R.835898d92226592bb14d7534abdec833?rik=4PmlGz3%2fNXuBBw&riu=http%3a%2f%2fwww.mengloria.com%2fcdn%2fshop%2fproducts%2f30_e6fc43e1-abbd-47b8-b944-115e92c0b52e.jpg%3fv%3d1664618597&ehk=qnohuGJFPmK5Bl2zd8wt%2bqKBfLpEwQmyA7lJnYmokEo%3d&risl=&pid=ImgRaw&r=0', category: 'Casual' },
    { id: 'shoe-8', name: 'The Glide Sandal', description: 'Recovery comfort slide.', price: 55.00, imageUrl: 'https://cdn-img.poizonapp.com/pro-img/origin-img/20230506/1e50087d49e14da19347b22a446eed46.jpg?x-oss-process=image/format,webp', category: 'Recovery' },
];

// --- UTILITY FUNCTIONS ---
const formatPrice = (price) => `$${price.toFixed(2)}`;
const q = (selector) => document.querySelector(selector);

/**
 * Simulates a quick view, demonstrating enhanced UI interaction.
 */
window.quickView = (productId) => {
    const product = products.find(p => p.id === productId);
    if (!product) return;
    showAlertDialog(`Quick View: ${product.name}\n\nCategory: ${product.category}\nPrice: ${formatPrice(product.price)}\n\n${product.description}\n\n(A detailed product page would normally load here.)`);
}

/**
 * Handles smooth scrolling for navigation links.
 */
window.handleNavClick = (event, targetId) => {
    event.preventDefault(); // Prevent default hash navigation
    const targetElement = document.getElementById(targetId);
    if (targetElement) {
        targetElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
};

/**
 * Creates a flying animation of the product image to the cart
 */
function animateAddToCart(button, product) {
    const productImage = button.closest('.product-card').querySelector('.product-image');
    const cartIcon = q('#cart-count').parentElement;
    
    // Create flying image
    const flyingImg = document.createElement('div');
    flyingImg.className = 'fly-to-cart';
    flyingImg.style.width = '50px';
    flyingImg.style.height = '50px';
    flyingImg.style.backgroundImage = `url(${product.imageUrl})`;
    flyingImg.style.backgroundSize = 'cover';
    flyingImg.style.borderRadius = '50%';
    flyingImg.style.boxShadow = '0 4px 15px rgba(0,0,0,0.3)';
    
    // Position at the product image
    const imgRect = productImage.getBoundingClientRect();
    flyingImg.style.left = imgRect.left + imgRect.width / 2 - 25 + 'px';
    flyingImg.style.top = imgRect.top + imgRect.height / 2 - 25 + 'px';
    
    document.body.appendChild(flyingImg);
    
    // Remove after animation
    setTimeout(() => {
        flyingImg.remove();
    }, 800);
    
    // Animate cart icon
    cartIcon.classList.add('cart-bounce');
    setTimeout(() => {
        cartIcon.classList.remove('cart-bounce');
    }, 600);
}

// --- INITIALIZATION ---
window.onload = async () => {
    // Initialize with localStorage
    currentUserId = localStorage.getItem('stride_user_id') || 'user_' + Math.random().toString(36).substr(2, 9);
    localStorage.setItem('stride_user_id', currentUserId);
    isAuthReady = true;
    
    console.log("App Ready. User ID:", currentUserId);
    q('#user-id-display').textContent = `User ID: ${currentUserId.substring(0, 8)}...`;
    
    loadCartFromStorage();
    renderProductList();
};

// --- LOCALSTORAGE CART FUNCTIONS ---

function loadCartFromStorage() {
    const savedCart = localStorage.getItem(`stride_cart_${currentUserId}`);
    if (savedCart) {
        cartState.items = JSON.parse(savedCart);
    } else {
        cartState.items = [];
    }
    
    // Recalculate totals
    cartState.count = cartState.items.reduce((acc, item) => acc + item.quantity, 0);
    cartState.total = cartState.items.reduce((acc, item) => acc + (item.price * item.quantity), 0);
    
    renderCartHeaderCount();
    renderCartModal();
}

function saveCartToStorage() {
    localStorage.setItem(`stride_cart_${currentUserId}`, JSON.stringify(cartState.items));
}

// --- CART OPERATIONS ---

/**
 * Adds an item to the cart or increments its quantity.
 */
window.addToCart = async (productId, buttonElement) => {
    const product = products.find(p => p.id === productId);
    if (!product) return;
    
    const button = buttonElement || event.target.closest('button');
    const originalContent = button.innerHTML;
    
    // Show loading state
    button.disabled = true;
    button.innerHTML = '<div class="spinner mx-auto"></div>';
    
    // Simulate async operation
    await new Promise(resolve => setTimeout(resolve, 500));
    
    try {
        const existingItemIndex = cartState.items.findIndex(item => item.id === productId);

        if (existingItemIndex > -1) {
            cartState.items[existingItemIndex].quantity += 1;
        } else {
            cartState.items.push({
                id: product.id,
                name: product.name,
                price: product.price,
                quantity: 1,
                imageUrl: product.imageUrl
            });
        }
        
        // Save to localStorage
        saveCartToStorage();
        
        // Recalculate totals
        cartState.count = cartState.items.reduce((acc, item) => acc + item.quantity, 0);
        cartState.total = cartState.items.reduce((acc, item) => acc + (item.price * item.quantity), 0);
        
        // Success feedback
        button.classList.add('adding');
        button.innerHTML = '<i class="ph-check-fill text-lg mr-1"></i> Added!';
        
        // Animate add to cart
        animateAddToCart(button, product);
        
        // Show success toast
        showToast(`Added 1x ${product.name} to cart!`);
        
        // Update UI
        renderCartHeaderCount();
        renderCartModal();
        
        // Reset button after delay
        setTimeout(() => {
            button.classList.remove('adding');
            button.innerHTML = originalContent;
            button.disabled = false;
        }, 1500);
        
    } catch (error) {
        console.error("Add to cart failed: ", error);
        button.innerHTML = originalContent;
        button.disabled = false;
        showToast("Failed to add item to cart. Please try again.", true);
    }
};

/**
 * Updates the quantity of a specific item in the cart.
 */
window.updateQuantity = async (productId, newQuantity) => {
    if (newQuantity < 0) return;

    const itemIndex = cartState.items.findIndex(item => item.id === productId);
    if (itemIndex > -1) {
        if (newQuantity === 0) {
            cartState.items.splice(itemIndex, 1);
            showToast("Item removed from cart.");
        } else {
            cartState.items[itemIndex].quantity = newQuantity;
        }
        
        // Save to localStorage
        saveCartToStorage();
        
        // Recalculate totals
        cartState.count = cartState.items.reduce((acc, item) => acc + item.quantity, 0);
        cartState.total = cartState.items.reduce((acc, item) => acc + (item.price * item.quantity), 0);
        
        // Update UI
        renderCartHeaderCount();
        renderCartModal();
    }
};

/**
 * Clears the entire cart after user confirmation.
 */
window.clearCart = () => {
     if (!cartState.items.length) {
        showToast("The cart is already empty.", true);
        return;
     }
     showConfirmationModal("Are you sure you want to clear your entire cart? This action cannot be undone.", async () => {
        cartState.items = [];
        saveCartToStorage();
        
        // Recalculate totals
        cartState.count = 0;
        cartState.total = 0;
        
        showToast("Your cart has been completely emptied!", false);
        toggleCartModal(false);
        renderCartHeaderCount();
        renderCartModal();
    });
};

window.checkout = () => {
     if (cartState.items.length === 0) {
        showToast("Your cart is empty. Nothing to check out!", true);
        return;
     }
     // Simulate checkout process using a custom alert modal
     showAlertDialog(`Thank you for your purchase! Your order total is ${formatPrice(cartState.total)}. This transaction is mocked.`);
     // A real app would transition to a payment page here.
};

// --- MODAL & TOAST CONTROLS ---

window.toggleCartModal = (show) => {
    const modal = q('#cart-modal');
    if (show) {
        modal.classList.remove('hidden');
        setTimeout(() => {
            modal.querySelector('.modal-content').classList.remove('translate-x-full');
        }, 10);
    } else {
        modal.querySelector('.modal-content').classList.add('translate-x-full');
        setTimeout(() => {
            modal.classList.add('hidden');
        }, 300);
    }
};

window.showConfirmationModal = (message, onConfirm) => {
    q('#confirm-message').textContent = message;
    confirmAction = onConfirm;
    q('#confirm-modal').classList.remove('hidden');
};

window.closeConfirmationModal = (confirmed) => {
    q('#confirm-modal').classList.add('hidden');
    if (confirmed && typeof confirmAction === 'function') {
        confirmAction();
    }
    confirmAction = () => {}; // Reset action
};

window.showAlertDialog = (message) => {
    q('#alert-message').textContent = message;
    q('#alert-modal').classList.remove('hidden');
};

window.closeAlertDialog = () => {
    q('#alert-modal').classList.add('hidden');
};

function showToast(message, isError = false) {
    const toast = q('#toast-message');
    if (!toast) return;

    toast.textContent = message;
    
    if (isError) {
        toast.classList.add('error');
        toast.classList.remove('toast');
    } else {
        toast.classList.add('toast');
        toast.classList.remove('error');
    }

    toast.classList.remove('opacity-0', 'translate-y-full');
    toast.classList.add('opacity-100', 'translate-y-0');

    setTimeout(() => {
        toast.classList.remove('opacity-100', 'translate-y-0');
        toast.classList.add('opacity-0', 'translate-y-full');
    }, 3000);
}

// --- UI RENDERING FUNCTIONS ---

function renderProductList() {
    const productGrid = q('#product-grid');
    if (!productGrid) return;
    
    // Remove placeholders before rendering real products
    productGrid.innerHTML = '';

    productGrid.innerHTML = products.map(p => `
        <div class="product-card bg-white rounded-xl shadow-lg flex flex-col justify-between border border-gray-100 relative group overflow-hidden">
            <!-- Category Badge -->
            <div class="absolute top-4 left-4 z-10">
                <span class="category-badge text-white text-xs font-bold px-3 py-1 rounded-full">${p.category}</span>
            </div>
            <!-- Quick View Button -->
            <button onclick="quickView('${p.id}')"
                    class="absolute top-4 right-4 z-10 p-2 bg-white/80 backdrop-blur-sm rounded-full text-secondary opacity-0 group-hover:opacity-100 transition duration-300 transform group-hover:scale-105 hover:bg-white focus:outline-none focus:ring-2 focus:ring-primary/50"
                    aria-label="Quick View">
                <i class="ph-eye-fill text-xl"></i>
            </button>
            <div class="product-image-container">
                <img src="${p.imageUrl}" alt="${p.name}" class="product-image w-full h-48 object-cover">
            </div>
            <div class="p-5 flex flex-col flex-grow">
                <h3 class="text-xl font-bold mb-2">${p.name}</h3>
                <p class="text-gray-500 text-sm mb-4 flex-grow">${p.description}</p>
                <div class="flex items-center justify-between mt-auto">
                    <div class="price-tag px-3 py-1 rounded-lg">
                        <span class="text-2xl font-bold text-primary">${formatPrice(p.price)}</span>
                    </div>
                    <button onclick="addToCart('${p.id}', this)"
                        class="btn-primary text-white py-2 px-4 rounded-full font-semibold shadow-md hover:shadow-xl focus:outline-none focus:ring-4 focus:ring-primary/50 text-sm transition duration-200">
                        <i class="ph-shopping-bag-fill text-lg mr-1"></i> Add
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

function renderCartHeaderCount() {
    const cartCountElement = q('#cart-count');
    const cartModalCountElement = q('#cart-item-count-modal');

    if(cartCountElement) {
        cartCountElement.textContent = cartState.count;
        cartCountElement.classList.toggle('hidden', cartState.count === 0);
    }
    if(cartModalCountElement) {
        cartModalCountElement.textContent = cartState.count;
    }
}

function renderCartModal() {
    const cartItemsContainer = q('#cart-items-container');
    const cartTotalElement = q('#cart-total');
    const checkoutButton = q('#checkout-button');

    if (!cartItemsContainer) return;

    if (cartState.items.length === 0) {
        cartItemsContainer.innerHTML = '<p class="text-center text-gray-500 py-8"><i class="ph-shopping-bag-open-fill text-4xl mb-2 text-gray-300"></i><br>Your cart is empty! Time to lace up and shop.</p>';
        cartTotalElement.textContent = formatPrice(0);
        checkoutButton.disabled = true;
        checkoutButton.classList.add('opacity-50', 'cursor-not-allowed');
        return;
    }
    
    checkoutButton.disabled = false;
    checkoutButton.classList.remove('opacity-50', 'cursor-not-allowed');

    cartItemsContainer.innerHTML = cartState.items.map(item => `
        <div class="cart-item flex items-center space-x-4 border-b pb-4 mb-4 last:border-b-0 last:pb-0 last:mb-0">
            <img src="${item.imageUrl}" alt="${item.name}" class="w-16 h-16 object-cover rounded-lg flex-shrink-0 border border-gray-200">
            <div class="flex-grow min-w-0">
                <h4 class="font-semibold text-secondary truncate">${item.name}</h4>
                <p class="text-sm text-gray-600">${formatPrice(item.price)} x ${item.quantity}</p>
                <p class="font-bold text-primary">${formatPrice(item.price * item.quantity)}</p>
            </div>
            <div class="flex items-center border border-gray-300 rounded-full overflow-hidden flex-shrink-0">
                <button onclick="updateQuantity('${item.id}', ${item.quantity - 1})" 
                        class="w-8 h-8 flex items-center justify-center text-lg hover:bg-red-50 transition duration-150"
                        aria-label="Decrease quantity">
                    <i class="ph-minus-bold text-sm"></i>
                </button>
                <span class="w-8 text-center text-sm font-medium">${item.quantity}</span>
                <button onclick="updateQuantity('${item.id}', ${item.quantity + 1})" 
                        class="w-8 h-8 flex items-center justify-center text-lg hover:bg-green-50 transition duration-150"
                        aria-label="Increase quantity">
                    <i class="ph-plus-bold text-sm"></i>
                </button>
            </div>
        </div>
    `).join('');

    cartTotalElement.textContent = formatPrice(cartState.total);
}