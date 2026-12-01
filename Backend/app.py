import os
import random
import re
from datetime import datetime, timedelta
import jwt
from flask import Flask, request, jsonify
from sqlalchemy.exc import IntegrityError
from flask_cors import CORS
from dotenv import load_dotenv
import resend
from werkzeug.utils import secure_filename
from models import db, Product, WaitingList, CartItem, OTP, ProductImage, PastOrder, CustomRequest, Review, User, TrinityCategory

load_dotenv()

resend.api_key = os.environ.get('RESEND_API_KEY')

app = Flask(__name__)
app.config['UPLOAD_FOLDER'] = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'static', 'product_images')
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

# Enable CORS for Next.js frontend (typically port 3000)
CORS(app, resources={r"/api/*": {"origins": "*"}}, supports_credentials=True)

# Database Configuration — Supabase PostgreSQL
database_url = os.environ.get('DATABASE_URL')
if not database_url:
    raise RuntimeError('DATABASE_URL environment variable is not set. Please configure your .env file.')
app.config['SQLALCHEMY_DATABASE_URI'] = database_url
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'absoluthings_super_secret_key_129847129')

db.init_app(app)

EMAIL_REGEX = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'

def validate_email(email):
    return re.match(EMAIL_REGEX, email) is not None

def generate_jwt_token(email):
    payload = {
        'email': email,
        'exp': datetime.utcnow() + timedelta(days=7)
    }
    return jwt.encode(payload, app.config['SECRET_KEY'], algorithm='HS256')

def verify_jwt_token(token):
    try:
        payload = jwt.decode(token, app.config['SECRET_KEY'], algorithms=['HS256'])
        return payload['email']
    except (jwt.ExpiredSignatureError, jwt.InvalidTokenError):
        return None

def token_required(f):
    def decorator(*args, **kwargs):
        token = None
        # Check authorization header
        if 'Authorization' in request.headers:
            auth_header = request.headers['Authorization']
            if auth_header.startswith('Bearer '):
                token = auth_header.split(" ")[1]
        
        if not token:
            return jsonify({'error': 'Authentication token is missing'}), 401
        
        email = verify_jwt_token(token)
        if not email:
            return jsonify({'error': 'Token is invalid or expired'}), 401
            
        return f(email, *args, **kwargs)
    
    # Flask routes need unique endpoint names
    decorator.__name__ = f.__name__
    return decorator

def admin_required(f):
    def decorator(*args, **kwargs):
        token = None
        # Check authorization header
        if 'Authorization' in request.headers:
            auth_header = request.headers['Authorization']
            if auth_header.startswith('Bearer '):
                token = auth_header.split(" ")[1]
        
        if not token:
            return jsonify({'error': 'Authentication token is missing'}), 401
        
        email = verify_jwt_token(token)
        if not email:
            return jsonify({'error': 'Token is invalid or expired'}), 401
            
        user = User.query.filter_by(email=email).first()
        if not user or not user.is_admin:
            return jsonify({'error': 'Admin privileges required'}), 403
            
        return f(email, *args, **kwargs)
    
    decorator.__name__ = f.__name__
    return decorator


def storefront_products(store_id):
    scope = Product.store_id == store_id
    if store_id == 'absoluthings':
        scope = scope | Product.store_id.is_(None)
    return Product.query.filter(scope)


def storefront_items(model, email, store_id):
    scope = model.store_id == store_id
    if store_id == 'absoluthings':
        scope = scope | model.store_id.is_(None)
    return model.query.filter_by(email=email).filter(scope).join(Product).filter(
        Product.id.in_(storefront_products(store_id).with_entities(Product.id))
    )


@app.errorhandler(500)
def handle_internal_error(error):
    db.session.rollback()
    return jsonify({'error': 'The server could not complete this request. Please try again.'}), 500


# --- API Routes ---

@app.route("/")
def health():
    return "OK"


@app.route('/api/products', methods=['GET'])
def get_products():
    products = storefront_products('absoluthings').order_by(Product.created_at.desc()).all()
    return jsonify([p.to_dict() for p in products]), 200

@app.route('/api/products/<product_id>', methods=['GET'])
def get_product(product_id):
    product = db.session.get(Product, product_id)
    if not product or product.store_id not in ('absoluthings', None):
        return jsonify({'error': 'Product not found'}), 404
    return jsonify(product.to_dict()), 200

# =====================================================================
# Dedicated Trinity Storefront Routes (/api/trinity/*)
# Public storefront data is isolated by store_id
# =====================================================================

@app.route('/api/trinity/products', methods=['GET'])
def get_trinity_products():
    """Returns products scoped to the Trinity sacred decor storefront."""
    products = storefront_products('trinity').order_by(Product.created_at.desc()).all()
    return jsonify([p.to_dict() for p in products]), 200

@app.route('/api/trinity/products/<product_id>', methods=['GET'])
def get_trinity_product(product_id):
    product = db.session.get(Product, product_id)
    if not product or product.store_id != 'trinity':
        return jsonify({'error': 'Trinity product not found'}), 404
    return jsonify(product.to_dict()), 200

@app.route('/api/trinity/orders', methods=['POST'])
def create_trinity_order():
    """Processes Trinity custom orders with scripture and engraving metadata."""
    data = request.get_json() or {}
    email = data.get('customer_email', '') or data.get('email', '')
    email = email.strip().lower()
    product_id = data.get('product_id', '').strip()
    quantity = int(data.get('quantity', 1))
    shipping_address = data.get('shipping_address') or {}
    pincode = str(shipping_address.get('pincode', '') or data.get('pincode', '')).strip()
    custom_engraving_data = data.get('custom_engraving_data') or {}

    if not email or not validate_email(email):
        return jsonify({'error': 'A valid email address is required'}), 400
    if not pincode:
        return jsonify({'error': 'Delivery pincode is required'}), 400
    if quantity < 1:
        return jsonify({'error': 'Quantity must be at least 1'}), 400

    product = db.session.get(Product, product_id)
    if not product or product.store_id != 'trinity':
        return jsonify({'error': f'Product {product_id} does not exist'}), 404

    # Generate unique order number
    order_no = f'#TRN-{random.randint(100000, 999999)}'
    while PastOrder.query.filter_by(order_no=order_no).first():
        order_no = f'#TRN-{random.randint(100000, 999999)}'

    new_order = PastOrder(
        order_no=order_no,
        email=email,
        product_id=product_id,
        quantity=quantity,
        pincode=pincode,
        status='Confirmed',
        store_id='trinity',
        custom_engraving_data=custom_engraving_data
    )
    db.session.add(new_order)
    db.session.commit()

    return jsonify({
        'message': f'Trinity sacred order placed successfully! Order code: {order_no}',
        'order_id': order_no,
        'order': new_order.to_dict()
    }), 201

@app.route('/api/trinity/auth/otp/request', methods=['POST'])
def trinity_request_otp():
    """Shared OTP request for Trinity storefront users with custom email branding."""
    data = request.get_json() or {}
    email = data.get('email', '').strip().lower()

    if not email or not validate_email(email):
        return jsonify({'error': 'A valid email address is required'}), 400

    otp_code = f"{random.randint(100000, 999999)}"
    expires_at = datetime.utcnow() + timedelta(minutes=5)

    OTP.query.filter_by(email=email).delete()
    new_otp = OTP(email=email, code=otp_code, expires_at=expires_at)
    db.session.add(new_otp)
    db.session.commit()

    try:
        if resend.api_key:
            from_email = os.environ.get('MAIL_FROM', 'noreply@absoluthings.com')
            resend.Emails.send({
                "from": from_email,
                "to": email,
                "subject": "Trinity Login OTP - AbsoluThings",
                "html": (
                    f"<p>Grace and peace to you.</p>"
                    f"<p>Your Trinity verification code is:</p>"
                    f"<h2 style='font-size: 26px; font-weight: bold; letter-spacing: 2px; color: #d97706; margin: 16px 0;'>{otp_code}</h2>"
                    f"<p>This code expires in 5 minutes.</p>"
                    f"<p>Trinity by AbsoluThings</p>"
                )
            })
    except Exception as e:
        print(f"Error sending Trinity OTP email: {e}")

    return jsonify({
        'message': 'OTP sent successfully (check your email)',
        'otp_debug': otp_code if not resend.api_key else None
    }), 200

@app.route('/api/trinity/auth/otp/verify', methods=['POST'])
def trinity_verify_otp():
    """Shared OTP verification for Trinity session."""
    data = request.get_json() or {}
    email = data.get('email', '').strip().lower()
    code = data.get('code', '').strip()

    if not email or not code:
        return jsonify({'error': 'Email and OTP code are required'}), 400

    otp_record = OTP.query.filter_by(email=email, code=code).first()
    if not otp_record:
        return jsonify({'error': 'Invalid OTP code'}), 400

    if otp_record.expires_at < datetime.utcnow():
        db.session.delete(otp_record)
        db.session.commit()
        return jsonify({'error': 'OTP code has expired'}), 400

    db.session.delete(otp_record)
    db.session.commit()

    token = generate_jwt_token(email)
    user = User.query.filter_by(email=email).first()
    if not user:
        user = User(email=email, is_admin=False)
        db.session.add(user)
        db.session.commit()

    return jsonify({
        'message': 'OTP verified successfully',
        'token': token,
        'email': email,
        'is_admin': user.is_admin
    }), 200

@app.route('/api/trinity/orders', methods=['GET'])
@token_required
def get_trinity_orders(email):
    """Retrieve order history for Trinity storefront user."""
    orders = storefront_items(PastOrder, email, 'trinity').order_by(PastOrder.created_at.desc()).all()
    return jsonify({
        'past_orders': [item.to_dict() for item in orders]
    }), 200

@app.route('/api/trinity/cart', methods=['GET'])
@token_required
def get_trinity_cart(email):
    """Retrieve user cart items scoped to Trinity."""
    cart_items = storefront_items(CartItem, email, 'trinity').filter(CartItem.email == email).all()
    return jsonify([item.to_dict() for item in cart_items]), 200

@app.route('/api/trinity/cart', methods=['POST'])
@token_required
def add_to_trinity_cart(email):
    """Add custom engraved items to user's database-backed cart."""
    data = request.get_json() or {}
    product_id = data.get('product_id', '').strip()
    quantity = int(data.get('quantity', 1))
    custom_engraving_data = data.get('custom_engraving_data') or {}

    if not product_id or quantity <= 0:
        return jsonify({'error': 'Product ID and positive quantity required'}), 400

    product = db.session.get(Product, product_id)
    if not product or product.store_id != 'trinity':
        return jsonify({'error': 'Product not found'}), 404

    item = CartItem(
        email=email,
        product_id=product_id,
        quantity=quantity,
        store_id='trinity',
        custom_engraving_data=custom_engraving_data
    )
    db.session.add(item)
    db.session.commit()
    return jsonify(item.to_dict()), 200

@app.route('/api/trinity/cart/remove', methods=['DELETE'])
@token_required
def remove_from_trinity_cart(email):
    data = request.get_json() or {}
    cart_item_id = data.get('cart_item_id')
    product_id = data.get('product_id', '').strip()

    if cart_item_id:
        item = storefront_items(CartItem, email, 'trinity').filter(CartItem.id == cart_item_id, CartItem.email == email).first()
    elif product_id:
        item = storefront_items(CartItem, email, 'trinity').filter(CartItem.product_id == product_id, CartItem.email == email).first()
    else:
        return jsonify({'error': 'cart_item_id or product_id required'}), 400

    if not item:
        return jsonify({'error': 'Item not found'}), 404

    db.session.delete(item)
    db.session.commit()
    return jsonify({'message': 'Item removed from Trinity cart'}), 200

# --- Admin API Routes ---

@app.route('/api/admin/check', methods=['GET'])
@admin_required
def check_admin(email):
    return jsonify({'is_admin': True, 'email': email}), 200

@app.route('/api/admin/upload', methods=['POST'])
@admin_required
def upload_file(email):
    if 'image' not in request.files:
        return jsonify({'error': 'No image file provided'}), 400
    file = request.files['image']
    if file.filename == '':
        return jsonify({'error': 'Empty filename'}), 400

    filename = secure_filename(file.filename)
    name, ext = os.path.splitext(filename)
    unique_filename = f"uploaded_image_{int(datetime.utcnow().timestamp())}{ext}"

    supabase_url = os.environ.get('SUPABASE_URL', 'https://edvfjwiedhxcgvhivhyv.supabase.co')
    supabase_key = os.environ.get('SUPABASE_SERVICE_KEY')

    if not supabase_key:
        return jsonify({'error': 'Missing SUPABASE_SERVICE_KEY in .env file. Please add it to use Supabase Storage.'}), 400

    # Upload to Supabase Storage
    try:
        import requests as http_requests
        bucket = 'product-images'
        file_bytes = file.read()
        content_type = file.content_type or 'image/jpeg'
        upload_url = f"{supabase_url}/storage/v1/object/{bucket}/{unique_filename}"
        headers = {
            'Authorization': f'Bearer {supabase_key}',
            'Content-Type': content_type,
            'x-upsert': 'true'
        }
        resp = http_requests.post(upload_url, headers=headers, data=file_bytes)
        if resp.status_code not in (200, 201):
            return jsonify({'error': f'Supabase upload failed: {resp.text}'}), 500
        image_url = f"{supabase_url}/storage/v1/object/public/{bucket}/{unique_filename}"
        return jsonify({'image_url': image_url}), 200
    except Exception as e:
        return jsonify({'error': f'Upload error: {str(e)}'}), 500


def trinity_category_names():
    names = {category.name for category in TrinityCategory.query.all()}
    for product in storefront_products('trinity').all():
        names.update(name for name in (product.categories or []) if isinstance(name, str) and name.strip())
    return sorted(names, key=str.casefold)


@app.route('/api/admin/trinity/categories', methods=['GET', 'POST'])
@admin_required
def admin_trinity_categories(email):
    if request.method == 'POST':
        name = (request.get_json() or {}).get('name')
        if not isinstance(name, str) or not name.strip() or len(name.strip()) > 100:
            return jsonify({'error': 'Enter a category name of 1 to 100 characters'}), 400
        name = name.strip()
        if name.casefold() == 'all' or any(existing.casefold() == name.casefold() for existing in trinity_category_names()):
            return jsonify({'error': 'This category already exists or is reserved'}), 409
        db.session.add(TrinityCategory(name=name))
        db.session.commit()
        return jsonify({'name': name}), 201
    return jsonify(trinity_category_names()), 200


@app.route('/api/admin/trinity/categories', methods=['DELETE'])
@admin_required
def admin_delete_trinity_category(email):
    name = (request.get_json() or {}).get('name')
    if not isinstance(name, str) or not name.strip():
        return jsonify({'error': 'Category name is required'}), 400
    name = name.strip()
    if name not in trinity_category_names():
        return jsonify({'error': 'Category not found'}), 404
    assigned = [product for product in storefront_products('trinity').all() if name in (product.categories or [])]
    if assigned:
        return jsonify({'error': f'Move the {len(assigned)} assigned product(s) to another category before deleting this category.'}), 409
    category = db.session.get(TrinityCategory, name)
    if category:
        db.session.delete(category)
        db.session.commit()
    return jsonify({'message': 'Category deleted'}), 200


@app.route('/api/admin/products', methods=['GET'])
@admin_required
def admin_get_products(email):
    """Shared admin catalog includes products from every storefront."""
    products = Product.query.order_by(Product.created_at.desc()).all()
    return jsonify([product.to_dict() for product in products]), 200


@app.route('/api/admin/products', methods=['POST'])
@admin_required
def admin_add_product(email):
    data = request.get_json() or {}
    name = data.get('name', '').strip()
    description = data.get('description', '').strip()
    price = data.get('price') # In cents
    image_url = data.get('image_url', '').strip()
    images = data.get('images', []) # list of gallery URLs
    is_available = data.get('is_available', False)
    size_details = data.get('size_details', '').strip()
    store_id = data.get('store_id', 'absoluthings').strip()

    if not name or price is None:
        return jsonify({'error': 'Name and price are required'}), 400

    categories = data.get('categories', []) if store_id == 'trinity' else []
    if store_id == 'trinity' and (not isinstance(categories, list) or len(categories) != 1 or not isinstance(categories[0], str) or categories[0] not in trinity_category_names()):
        return jsonify({'error': 'Select a valid Trinity category'}), 400

    # Auto-generate ID based on store prefix
    prefix = 'trinity' if store_id == 'trinity' else 'thing'
    count = Product.query.filter(Product.store_id == store_id).count()
    product_id = f"{prefix}-{count + 1:03d}"
    # Ensure uniqueness in case of gaps
    while db.session.get(Product, product_id):
        count += 1
        product_id = f"{prefix}-{count + 1:03d}"

    new_prod = Product(
        id=product_id,
        name=name,
        description=description,
        price=int(price),
        image_url=image_url,
        is_available=is_available,
        size_details=size_details,
        store_id=store_id,
        categories=categories
    )
    db.session.add(new_prod)
    db.session.flush()

    if image_url:
        if image_url in images:
            images.remove(image_url)
        images.insert(0, image_url)

    for idx, url in enumerate(images):
        new_img = ProductImage(product_id=product_id, image_url=url, display_order=idx)
        db.session.add(new_img)

    db.session.commit()
    return jsonify(new_prod.to_dict()), 201

@app.route('/api/admin/products/<product_id>', methods=['PUT'])
@admin_required
def admin_update_product(email, product_id):
    product = db.session.get(Product, product_id)
    if not product:
        return jsonify({'error': 'Product not found'}), 404

    data = request.get_json() or {}
    target_store = data.get('store_id', product.store_id or 'absoluthings')
    categories = data.get('categories', product.categories or []) if target_store == 'trinity' else []
    if target_store == 'trinity' and (not isinstance(categories, list) or not categories or ('categories' in data and len(categories) != 1) or any(not isinstance(category, str) or category not in trinity_category_names() for category in categories)):
        return jsonify({'error': 'Select a valid Trinity category'}), 400
    product.categories = categories
    name = data.get('name')
    description = data.get('description')
    price = data.get('price')
    image_url = data.get('image_url')
    images = data.get('images') # list of gallery URLs
    is_available = data.get('is_available')
    size_details = data.get('size_details')

    if name is not None:
        product.name = name.strip()
    if description is not None:
        product.description = description.strip()
    if price is not None:
        product.price = int(price)
    if image_url is not None:
        product.image_url = image_url.strip()
    if is_available is not None:
        product.is_available = bool(is_available)
    if size_details is not None:
        product.size_details = size_details.strip()
    store_id = data.get('store_id')
    if store_id is not None:
        product.store_id = store_id.strip()

    if images is not None:
        # Ensure the primary image is always the first in the gallery
        current_primary = product.image_url
        if current_primary:
            if current_primary in images:
                images.remove(current_primary)
            images.insert(0, current_primary)

        # Clear existing images
        ProductImage.query.filter_by(product_id=product_id).delete()
        for idx, url in enumerate(images):
            new_img = ProductImage(product_id=product_id, image_url=url, display_order=idx)
            db.session.add(new_img)

    db.session.commit()
    return jsonify(product.to_dict()), 200

@app.route('/api/admin/products/<product_id>', methods=['DELETE'])
@admin_required
def admin_delete_product(email, product_id):
    product = db.session.get(Product, product_id)
    if not product:
        return jsonify({'error': 'Product not found'}), 404

    if PastOrder.query.filter_by(product_id=product_id).first():
        return jsonify({'error': 'This product has order history and cannot be deleted. Mark it unavailable instead.'}), 409

    try:
        db.session.delete(product)
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return jsonify({'error': 'This product is still referenced by other records and cannot be deleted.'}), 409
    return jsonify({'message': 'Product deleted successfully'}), 200


@app.route('/api/waitinglist/join', methods=['POST'])
def join_waiting_list():
    data = request.get_json() or {}
    email = data.get('email', '').strip().lower()
    product_id = data.get('product_id', '').strip()
    pincode = data.get('pincode', '').strip()

    if not email or not validate_email(email):
        return jsonify({'error': 'A valid email address is required'}), 400
    if not pincode:
        return jsonify({'error': 'Pincode is required'}), 400

    product = db.session.get(Product, product_id)
    if not product or product.store_id not in ('absoluthings', None):
        return jsonify({'error': f'Product {product_id} does not exist'}), 404

    # Check if already joined
    existing = WaitingList.query.filter_by(email=email, product_id=product_id).first()
    if existing:
        return jsonify({'error': 'You are already on the waiting list for this product'}), 400

    new_entry = WaitingList(email=email, product_id=product_id, pincode=pincode)
    db.session.add(new_entry)
    db.session.commit()

    return jsonify({
        'message': 'Successfully joined the waiting list',
        'entry': new_entry.to_dict()
    }), 201

@app.route('/api/orders/create', methods=['POST'])
def create_direct_order():
    data = request.get_json() or {}
    email = data.get('email', '').strip().lower()
    product_id = data.get('product_id', '').strip()
    pincode = data.get('pincode', '').strip()
    quantity = int(data.get('quantity', 1))

    if not email or not validate_email(email):
        return jsonify({'error': 'A valid email address is required'}), 400
    if not pincode:
        return jsonify({'error': 'Pincode is required'}), 400
    if quantity < 1:
        return jsonify({'error': 'Quantity must be at least 1'}), 400

    product = db.session.get(Product, product_id)
    if not product or product.store_id not in ('absoluthings', None):
        return jsonify({'error': f'Product {product_id} does not exist'}), 404

    # Generate unique order number
    order_no = f'#ORD-{random.randint(100000, 999999)}'
    while PastOrder.query.filter_by(order_no=order_no).first():
        order_no = f'#ORD-{random.randint(100000, 999999)}'

    new_order = PastOrder(
        order_no=order_no,
        email=email,
        product_id=product_id,
        quantity=quantity,
        pincode=pincode,
        status='Confirmed'
    )
    db.session.add(new_order)
    db.session.commit()

    return jsonify({
        'message': f'Order placed successfully! Your order number is {order_no}.',
        'order': new_order.to_dict()
    }), 201

@app.route('/api/products/<product_id>/reviews', methods=['GET'])
def get_reviews(product_id):
    product = db.session.get(Product, product_id)
    if not product or product.store_id not in ('absoluthings', None):
        return jsonify({'error': 'Product not found'}), 404
    reviews = Review.query.filter_by(product_id=product_id).order_by(Review.created_at.desc()).all()
    return jsonify([r.to_dict() for r in reviews]), 200

@app.route('/api/products/<product_id>/reviews', methods=['POST'])
def create_review(product_id):
    product = db.session.get(Product, product_id)
    if not product or product.store_id not in ('absoluthings', None):
        return jsonify({'error': 'Product not found'}), 404

    data = request.get_json() or {}
    reviewer_name = data.get('reviewer_name', '').strip()
    rating = data.get('rating')
    comment = data.get('comment', '').strip()

    if not reviewer_name or not comment:
        return jsonify({'error': 'Name and comment are required'}), 400
    if rating is None or int(rating) < 1 or int(rating) > 5:
        return jsonify({'error': 'Rating must be between 1 and 5'}), 400

    new_review = Review(
        product_id=product_id,
        reviewer_name=reviewer_name,
        rating=int(rating),
        comment=comment
    )
    db.session.add(new_review)
    db.session.commit()

    return jsonify({
        'message': 'Review submitted successfully!',
        'review': new_review.to_dict()
    }), 201

@app.route('/api/custom-requests', methods=['POST'])
def create_custom_request():
    data = request.get_json() or {}
    name = data.get('name', '').strip()
    # Accept 'contact' (email or phone) or legacy 'email' field
    contact = data.get('contact', '') or data.get('email', '')
    contact = contact.strip()
    description = data.get('description', '').strip()

    if not name or not contact:
        return jsonify({'error': 'Name and contact (email or phone) are required'}), 400

    new_req = CustomRequest(
        name=name,
        email=contact,
        material='Not specified',
        quantity=1,
        description=description
    )
    db.session.add(new_req)
    db.session.commit()

    return jsonify({'message': 'Thanks! Our team will reach out to you soon.'}), 201


@app.route('/api/auth/otp/request', methods=['POST'])
def request_otp():
    data = request.get_json() or {}
    email = data.get('email', '').strip().lower()

    if not email or not validate_email(email):
        return jsonify({'error': 'A valid email address is required'}), 400

    # Generate 6-digit OTP
    otp_code = f"{random.randint(100000, 999999)}"
    expires_at = datetime.utcnow() + timedelta(minutes=5)

    # Clean old OTPs for this email
    OTP.query.filter_by(email=email).delete()

    new_otp = OTP(email=email, code=otp_code, expires_at=expires_at)
    db.session.add(new_otp)
    db.session.commit()

    # Send email via Resend
    email_sent = False
    try:
        if resend.api_key:
            from_email = os.environ.get('MAIL_FROM', 'noreply@absoluthings.com')
            resend.Emails.send({
                "from": from_email,
                "to": email,
                "subject": "OTP absoluThings",
                "html": (
                    f"<p>Your verification code is:</p>"
                    f"<h2 style='font-size: 24px; font-weight: bold; letter-spacing: 2px; margin: 16px 0;'>{otp_code}</h2>"
                    f"<p>This code will expire in 5 minutes.</p>"
                    f"<p>If you did not request this code, you can safely ignore this email.</p>"
                    f"<p>Thank you,<br/>AbsolutThings</p>"
                )
            })
            email_sent = True
    except Exception as e:
        print(f"Error sending email via Resend: {e}")

    return jsonify({
        'message': 'OTP sent successfully (check your email)'
    }), 200

@app.route('/api/auth/otp/verify', methods=['POST'])
def verify_otp():
    data = request.get_json() or {}
    email = data.get('email', '').strip().lower()
    code = data.get('code', '').strip()

    if not email or not code:
        return jsonify({'error': 'Email and OTP code are required'}), 400

    otp_record = OTP.query.filter_by(email=email, code=code).first()

    if not otp_record:
        return jsonify({'error': 'Invalid OTP code'}), 400

    if otp_record.expires_at < datetime.utcnow():
        db.session.delete(otp_record)
        db.session.commit()
        return jsonify({'error': 'OTP code has expired'}), 400

    # Clean up OTP record after successful verification
    db.session.delete(otp_record)
    db.session.commit()

    # Generate session JWT token
    token = generate_jwt_token(email)

    user = User.query.filter_by(email=email).first()
    if not user:
        user = User(email=email, is_admin=False)
        db.session.add(user)
        db.session.commit()
    is_admin = user.is_admin

    return jsonify({
        'message': 'OTP verified successfully',
        'token': token,
        'email': email,
        'is_admin': is_admin
    }), 200

# --- Orders API Routes ---

@app.route('/api/orders', methods=['GET'])
@token_required
def get_orders(email):
    waiting_entries = WaitingList.query.filter_by(email=email).join(Product).filter(Product.id.in_(storefront_products('absoluthings').with_entities(Product.id))).all()
    past_orders = storefront_items(PastOrder, email, 'absoluthings').all()
    return jsonify({
        'waiting_list': [item.to_dict() for item in waiting_entries],
        'past_orders': [item.to_dict() for item in past_orders]
    }), 200

# --- Cart API Routes ---

@app.route('/api/cart', methods=['GET'])
@token_required
def get_cart(email):
    cart_items = storefront_items(CartItem, email, 'absoluthings').filter(CartItem.email == email).all()
    return jsonify([item.to_dict() for item in cart_items]), 200

@app.route('/api/cart', methods=['POST'])
@token_required
def add_to_cart(email):
    data = request.get_json() or {}
    product_id = data.get('product_id', '').strip()
    quantity = int(data.get('quantity', 1))

    if not product_id or quantity <= 0:
        return jsonify({'error': 'Product ID and a positive quantity are required'}), 400

    product = db.session.get(Product, product_id)
    if not product or product.store_id not in ('absoluthings', None):
        return jsonify({'error': 'Product not found'}), 404

    # Check if item already in cart
    item = storefront_items(CartItem, email, 'absoluthings').filter(CartItem.product_id == product_id).first()
    if item:
        item.quantity += quantity
    else:
        item = CartItem(email=email, product_id=product_id, quantity=quantity)
        db.session.add(item)

    db.session.commit()
    return jsonify(item.to_dict()), 200

@app.route('/api/cart/update', methods=['PUT'])
@token_required
def update_cart_quantity(email):
    data = request.get_json() or {}
    product_id = data.get('product_id', '').strip()
    quantity = int(data.get('quantity', 0))

    if not product_id or quantity < 0:
        return jsonify({'error': 'Product ID and a valid quantity are required'}), 400

    item = storefront_items(CartItem, email, 'absoluthings').filter(CartItem.product_id == product_id).first()
    if not item:
        return jsonify({'error': 'Item not found in cart'}), 404

    if quantity == 0:
        db.session.delete(item)
    else:
        item.quantity = quantity

    db.session.commit()
    
    # Return updated cart
    cart_items = storefront_items(CartItem, email, 'absoluthings').filter(CartItem.email == email).all()
    return jsonify([item.to_dict() for item in cart_items]), 200

@app.route('/api/cart/remove', methods=['DELETE'])
@token_required
def remove_from_cart(email):
    data = request.get_json() or {}
    product_id = data.get('product_id', '').strip()

    if not product_id:
        return jsonify({'error': 'Product ID is required'}), 400

    item = storefront_items(CartItem, email, 'absoluthings').filter(CartItem.product_id == product_id).first()
    if not item:
        return jsonify({'error': 'Item not found in cart'}), 404

    db.session.delete(item)
    db.session.commit()

    return jsonify({'message': 'Item removed from cart'}), 200

# Create DB script runner helper
@app.cli.command("init-db")
def init_db():
    """Initialize the database."""
    db.create_all()
    admin_emails = ['admin@absoluthings.com', 'demo@absoluthings.com', 'robin@absoluthings.com']
    for email in admin_emails:
        existing = User.query.filter_by(email=email).first()
        if not existing:
            db.session.add(User(email=email, is_admin=True))
    db.session.commit()
    print("Database initialized successfully!")

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
        admin_emails = ['admin@absoluthings.com', 'demo@absoluthings.com', 'robin@absoluthings.com']
        for email in admin_emails:
            existing = User.query.filter_by(email=email).first()
            if not existing:
                db.session.add(User(email=email, is_admin=True))
        db.session.commit()
        # Seed dummy delivered orders if none exist
        if PastOrder.query.count() == 0:
            p1 = db.session.get(Product, 'thing-001')
            p2 = db.session.get(Product, 'thing-002')
            if p1:
                db.session.add(PastOrder(
                    order_no='#ORD-111111',
                    email='demo@absoluthings.com',
                    product_id=p1.id,
                    quantity=1,
                    pincode='560001',
                    status='Delivered'
                ))
            if p2:
                db.session.add(PastOrder(
                    order_no='#ORD-222222',
                    email='demo@absoluthings.com',
                    product_id=p2.id,
                    quantity=1,
                    pincode='560001',
                    status='Delivered'
                ))
            if p1 or p2:
                db.session.commit()
                print("Seeded delivered orders for testing.")
                

    app.run(
        host='0.0.0.0',
        port=int(os.environ.get('PORT', 5000)),
        debug=False
    )
