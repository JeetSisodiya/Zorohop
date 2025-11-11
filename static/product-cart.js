// Product Cart Integration Script
// Add this to product pages to enable add to cart functionality

document.addEventListener('DOMContentLoaded', function() {
    // Load cart.js if not already loaded
    if (typeof ShoppingCart === 'undefined') {
        const script = document.createElement('script');
        script.src = '../static/cart.js';
        document.head.appendChild(script);
    }

    // Wait for cart to be available
    setTimeout(() => {
        const cart = new ShoppingCart();
        
        // Find all add to cart buttons
        const addToCartButtons = document.querySelectorAll('.add-to-cart, .button.add-to-cart');
        
        addToCartButtons.forEach(button => {
            button.addEventListener('click', function(e) {
                e.preventDefault();
                
                // Find the product container
                const product = this.closest('.product');
                if (!product) return;
                
                // Extract product information
                const productName = product.querySelector('h3')?.textContent || 
                                   product.querySelector('.product-info h3')?.textContent || 
                                   'Product';
                const priceText = product.querySelector('.price')?.textContent || 
                                 product.querySelector('.product-info .price')?.textContent || 
                                 '$0.00';
                const price = parseFloat(priceText.replace(/[^0-9.]/g, ''));
                const image = product.querySelector('img')?.src || '';
                
                // Generate unique ID
                const productId = productName.toLowerCase().replace(/\s+/g, '-') + '-' + Date.now();
                
                // Add to cart
                cart.addItem({
                    id: productId,
                    name: productName,
                    price: price,
                    image: image,
                    quantity: 1
                });
            });
        });

        // Find all buy now buttons
        const buyNowButtons = document.querySelectorAll('.buy-now, .button.buy-now');
        
        buyNowButtons.forEach(button => {
            button.addEventListener('click', function(e) {
                e.preventDefault();
                
                // Find the product container
                const product = this.closest('.product');
                if (!product) return;
                
                // Extract product information
                const productName = product.querySelector('h3')?.textContent || 
                                   product.querySelector('.product-info h3')?.textContent || 
                                   'Product';
                const priceText = product.querySelector('.price')?.textContent || 
                                 product.querySelector('.product-info .price')?.textContent || 
                                 '$0.00';
                const price = parseFloat(priceText.replace(/[^0-9.]/g, ''));
                const image = product.querySelector('img')?.src || '';
                
                // Generate unique ID
                const productId = productName.toLowerCase().replace(/\s+/g, '-') + '-' + Date.now();
                
                // Clear cart and add single item
                cart.clearCart();
                cart.addItem({
                    id: productId,
                    name: productName,
                    price: price,
                    image: image,
                    quantity: 1
                });
                
                // Redirect to checkout
                setTimeout(() => {
                    window.location.href = '../templates/checkout.html';
                }, 500);
            });
        });
    }, 100);
});

