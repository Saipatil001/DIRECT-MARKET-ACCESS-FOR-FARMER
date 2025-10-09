from flask import Flask, request, jsonify, Blueprint
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime
import json

# --- Initialize Extensions ---
db = SQLAlchemy()
migrate = Migrate()

# --- Create App Factory ---
def create_app():
    app = Flask(__name__)
    app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///farmdirect.db'
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

    # ✅ Allow all origins for all routes
    CORS(
        app,
        resources={r"/*": {"origins": "*"}},
        supports_credentials=True
    )

    db.init_app(app)
    migrate.init_app(app, db)

    # --- Register Blueprints (defined below) ---
    app.register_blueprint(auth_bp, url_prefix='/api')
    app.register_blueprint(prod_bp, url_prefix='/api')
    app.register_blueprint(bank_bp, url_prefix='/api')
    app.register_blueprint(orders_bp, url_prefix='/api')

    # --- Health Check Route ---
    @app.route('/', methods=['GET'])
    def get_status():
        return jsonify({'status': 'running'})

    return app


# --- Database Models ---
class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password = db.Column(db.String(200), nullable=False)
    role = db.Column(db.String(20), nullable=False)
    number = db.Column(db.String(20), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)


class Product(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(150), nullable=False)
    category = db.Column(db.String(100))
    price = db.Column(db.Float, nullable=False)
    quantity = db.Column(db.Integer, nullable=False)
    features = db.Column(db.Text)
    image = db.Column(db.String(200))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)


class BankDetail(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_email = db.Column(db.String(120), db.ForeignKey('user.email'), nullable=False)
    name = db.Column(db.String(100), nullable=False)
    number = db.Column(db.String(30), nullable=False)
    ifsc = db.Column(db.String(20), nullable=False)


class Order(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    cart = db.Column(db.JSON, nullable=False)
    total = db.Column(db.Float, nullable=False)
    user_email = db.Column(db.String(120), nullable=False)
    address = db.Column(db.Text, nullable=False)
    payment_method = db.Column(db.String(50), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)


# --- Auth Routes ---
auth_bp = Blueprint('auth', __name__)

@auth_bp.route('/auth/register', methods=['POST', 'OPTIONS'])
def register():
    if request.method == 'OPTIONS':
        return jsonify({'message': 'CORS preflight passed'}), 200

    try:
        data = request.get_json()
        print("Received data:", json.dumps(data, indent=4))
        if not data:
            
            return jsonify({'success': False, 'message': 'Invalid JSON'}), 400

        if 'email' not in data or 'password' not in data or 'role' not in data:
            return jsonify({'success': False, 'message': 'Missing required fields'}), 400

        if User.query.filter_by(email=data['email']).first():
            return jsonify({'success': False, 'message': 'User already exists'}), 409

        hashed = generate_password_hash(data['password'])
        user = User(
            name=data['name'],
            email=data['email'],
            password=hashed,
            role=data['role'],
            number=data.get('number')
        )
        db.session.add(user)
        db.session.commit()

        return jsonify({'success': True, 'message': 'Registration successful'}), 201
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500


@auth_bp.route('/auth/login', methods=['POST', 'OPTIONS'])
def login():
    if request.method == 'OPTIONS':
        return jsonify({'message': 'CORS preflight passed'}), 200

    data = request.get_json()
    print("Received data:", data)  # Log the received JSON data

    if 'email' not in data or 'password' not in data:
        return jsonify({'success': False, 'message': 'Missing email or password'}), 400

    user = User.query.filter_by(email=data['email']).first()
    if not user or not check_password_hash(user.password, data['password']):
        return jsonify({'success': False, 'message': 'Invalid credentials'}), 401

    return jsonify({
            'name': user.name,
            'role': user.role,
            'email': user.email,
            'number': user.number
    })


# --- Product Routes ---
prod_bp = Blueprint('products', __name__)

@prod_bp.route('/products', methods=['GET' , 'OPTIONS'])
def list_products():
    prods = Product.query.all()
    return jsonify([{
        'id': p.id, 'name': p.name, 'category': p.category,
        'price': p.price, 'quantity': p.quantity,
        'features': p.features, 'image': p.image
    } for p in prods])


@prod_bp.route('/products', methods=['POST', 'OPTIONS'])
def add_product():
    if request.method == 'OPTIONS':
        return jsonify({'message': 'CORS preflight passed'}), 200

    data = request.get_json()
    print("📩 Received data:", request.get_json())

    p = Product(
        name=data['name'],
        category=data.get('category'),
        price=float(data['price']),
        quantity=int(data['quantity']),
        features=data.get('features'),
        image=data.get('image', '')
    )
    db.session.add(p)
    db.session.commit()

    return jsonify({'success': True, 'product': {
        'id': p.id, 'name': p.name, 'category': p.category,
        'price': p.price, 'quantity': p.quantity,
        'features': p.features, 'image': p.image
    }})
# --- Bank Routes ---
bank_bp = Blueprint('bank', __name__)

@bank_bp.route('/bank/bank-details', methods=['POST', 'OPTIONS'])
def post_bank():
    print("Method") 
    if request.method == 'OPTIONS':
        return jsonify({'message': 'CORS preflight passed'}), 200

    # Log the raw request data
    data = request.get_json()
    print("Received data:", data)

    # Ensure that email exists in the data
    if 'email' not in data:
        return jsonify({'success': False, 'message': 'Email is required'}), 400

    # Continue with your logic...
    bd = BankDetail.query.filter_by(user_email=data['email']).first()
    if bd:
        bd.name, bd.number, bd.ifsc = data['name'], data['number'], data['ifsc']
    else:
        bd = BankDetail(user_email=data['email'],
                        name=data['name'], number=data['number'], ifsc=data['ifsc'])
        db.session.add(bd)
    db.session.commit()
    return jsonify({'success': True, 'bank_details': {
        'name': bd.name, 'number': bd.number, 'ifsc': bd.ifsc
    }})



# @bank_bp.route('/bank-details', methods=['GET'])
# def get_bank():
#     email = request.args.get('email')
#     bd = BankDetail.query.filter_by(user_email=email).first()
#     if not bd:
#         return jsonify({'success': False, 'message': 'No bank details found'}), 404
#     return jsonify({'success': True, 'bank_details': {
#         'name': bd.name, 'number': bd.number, 'ifsc': bd.ifsc
#     }})


# --- Orders Routes ---
orders_bp = Blueprint('orders', __name__)

@orders_bp.route('/orders', methods=['POST'])
def place_order():
    data = request.get_json()
    o = Order(
        cart=data['cart'], total=data['total'],
        user_email=data['user']['email'],
        address=data['address'], payment_method=data['payment_method']
    )
    db.session.add(o)
    db.session.commit()
    return jsonify({'success': True, 'order_id': o.id})


# --- Run Server ---
if __name__ == "__main__":
    app = create_app()
    with app.app_context():
        db.create_all()
    app.run(host='0.0.0.0', port=5000, debug=True)
