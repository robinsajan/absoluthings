"""
Seed Trinity sacred products into Supabase/PostgreSQL.
Additive operation: Will not delete or alter any existing AbsoluThings products.
"""
from dotenv import load_dotenv
load_dotenv()

from app import app
from models import db, Product

TRINITY_SEEDS = [
    {
        "id": "trinity-001",
        "name": "Sanctuary Illuminated Cross",
        "description": "Precision 3D printed with micro-diffusing lattice geometry. Integrated warm LED backlighting projects a soft golden radiance, creating a contemplative sanctuary atmosphere in any home or prayer nook.",
        "price": 189900,
        "image_url": "https://images.unsplash.com/photo-1544860707-c352cc5a92e3?auto=format&fit=crop&w=800&q=80",
        "is_available": True,
        "size_details": "22 cm (H) x 14 cm (W) x 3.5 cm (D)",
        "store_id": "trinity",
        "categories": ["Illuminated Decor", "Desk & Shelf", "Baptism & Gifts"],
        "customization_schema": {
            "supportsEngraving": True,
            "maxVerseChars": 90,
            "supportsLed": True,
            "ledColorOptions": [
                "Warm Golden Amber (2700K)",
                "Celestial Candlelight (2200K)",
                "Pure Pearl White (4000K)"
            ],
            "materials": ["silk-gold", "marble-pla", "wood-pla", "matte-slate"]
        }
    },
    {
        "id": "trinity-002",
        "name": "Bethlehem Nativity Shadow Lightbox",
        "description": "Seven precisely sliced optical depth layers depicting the holy nativity. Custom engraved backplate holds your family Scripture or blessing.",
        "price": 249900,
        "image_url": "https://images.unsplash.com/photo-1512474932049-78ac69ede12c?auto=format&fit=crop&w=800&q=80",
        "is_available": True,
        "size_details": "18 cm (H) x 18 cm (W) x 6 cm (D)",
        "store_id": "trinity",
        "categories": ["Nativity & Seasonal", "Illuminated Decor", "Housewarming"],
        "customization_schema": {
            "supportsEngraving": True,
            "maxVerseChars": 80,
            "supportsLed": True,
            "ledColorOptions": [
                "Warm Golden Amber (2700K)",
                "Star of Bethlehem White"
            ],
            "materials": ["silk-gold", "marble-pla", "wood-pla"]
        }
    },
    {
        "id": "trinity-003",
        "name": "The Armor of God Scripture Plaque",
        "description": "Ephesians 6:10-18 rendered in tactile 3D relief typography. Engineered with an inclined pedestal for work desks, bedside tables, or study spaces.",
        "price": 129900,
        "image_url": "https://images.unsplash.com/photo-1507692049790-de58290a4334?auto=format&fit=crop&w=800&q=80",
        "is_available": True,
        "size_details": "16 cm (W) x 12 cm (H) x 4 cm (Stand D)",
        "store_id": "trinity",
        "categories": ["Desk & Shelf", "Scripture Plaques", "Baptism & Gifts"],
        "customization_schema": {
            "supportsEngraving": True,
            "maxVerseChars": 120,
            "supportsLed": False,
            "materials": ["silk-gold", "marble-pla", "wood-pla", "matte-slate"]
        }
    },
    {
        "id": "trinity-004",
        "name": "Serenity Desk Rosary & Ring Well",
        "description": "A dedicated tactile keepsake vessel for rosaries, rings, and devotional tokens. Smooth sculpted contours inspired by classical Romanesque architecture.",
        "price": 99900,
        "image_url": "https://images.unsplash.com/photo-1543165796-5426273eaab3?auto=format&fit=crop&w=800&q=80",
        "is_available": True,
        "size_details": "12 cm Diameter x 5 cm Height",
        "store_id": "trinity",
        "categories": ["Desk & Shelf", "Housewarming", "Baptism & Gifts"],
        "customization_schema": {
            "supportsEngraving": True,
            "maxVerseChars": 50,
            "supportsLed": False,
            "materials": ["silk-gold", "marble-pla", "matte-slate"]
        }
    }
]

def seed_trinity():
    with app.app_context():
        db.create_all()
        for item in TRINITY_SEEDS:
            prod = db.session.get(Product, item['id'])
            if not prod:
                new_p = Product(
                    id=item['id'],
                    name=item['name'],
                    description=item['description'],
                    price=item['price'],
                    image_url=item['image_url'],
                    is_available=item['is_available'],
                    size_details=item['size_details'],
                    store_id=item['store_id'],
                    categories=item['categories'],
                    customization_schema=item['customization_schema']
                )
                db.session.add(new_p)
                print(f"Added Trinity item: {item['name']}")
            else:
                prod.store_id = item['store_id']
                prod.categories = item['categories']
                prod.customization_schema = item['customization_schema']
                print(f"Updated existing item with Trinity metadata: {item['name']}")
        
        db.session.commit()
        print("Trinity seeding completed successfully!")

if __name__ == '__main__':
    seed_trinity()
