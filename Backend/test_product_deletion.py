"""Deletion regression tests use only an isolated in-memory database."""
import os
os.environ['DATABASE_URL'] = 'sqlite:///:memory:'
os.environ['SECRET_KEY'] = 'isolated-test-key'

import unittest
from unittest.mock import patch
from sqlalchemy import event
from sqlalchemy.exc import IntegrityError
from app import app, generate_jwt_token
from models import db, Product, CartItem, WaitingList, ProductImage, Review, PastOrder, User


class ProductDeletionTests(unittest.TestCase):
    def setUp(self):
        self.context = app.app_context()
        self.context.push()
        app.config['TESTING'] = True
        with db.engine.connect() as connection:
            connection.exec_driver_sql('PRAGMA foreign_keys=ON')
        db.create_all()
        db.session.add(User(email='admin@example.com', is_admin=True))
        db.session.add_all([
            Product(id='trinity-001', name='Cross', price=100, store_id='trinity'),
            Product(id='thing-001', name='Other', price=100, store_id='absoluthings'),
        ])
        db.session.commit()
        self.client = app.test_client()
        self.headers = {'Authorization': 'Bearer ' + generate_jwt_token('admin@example.com')}

    def tearDown(self):
        db.session.remove()
        db.drop_all()
        self.context.pop()

    def delete(self):
        return self.client.delete('/api/admin/products/trinity-001', headers=self.headers)

    def test_deletes_cart_waiting_list_images_and_reviews_without_null_foreign_keys(self):
        db.session.add_all([
            CartItem(email='buyer@example.com', product_id='trinity-001', store_id='trinity'),
            CartItem(email='buyer@example.com', product_id='thing-001'),
            WaitingList(email='buyer@example.com', product_id='trinity-001', pincode='123456'),
            ProductImage(product_id='trinity-001', image_url='https://example.com/image.png'),
            Review(product_id='trinity-001', reviewer_name='Buyer', rating=5, comment='Good'),
        ])
        db.session.commit()
        response = self.delete()
        self.assertEqual(response.status_code, 200, response.get_json())
        self.assertIsNone(db.session.get(Product, 'trinity-001'))
        self.assertEqual(CartItem.query.count(), 1)
        self.assertEqual(CartItem.query.first().product_id, 'thing-001')
        for model in (WaitingList, ProductImage, Review):
            self.assertEqual(model.query.count(), 0)

    def test_order_history_prevents_deletion_and_preserves_cart(self):
        db.session.add(PastOrder(order_no='TEST-1', email='buyer@example.com', product_id='trinity-001', pincode='123456', store_id='trinity'))
        db.session.add(CartItem(email='buyer@example.com', product_id='trinity-001'))
        db.session.commit()
        response = self.delete()
        self.assertEqual(response.status_code, 409)
        self.assertIn('order history', response.get_json()['error'])
        self.assertIsNotNone(db.session.get(Product, 'trinity-001'))
        self.assertEqual(PastOrder.query.count(), 1)
        self.assertEqual(CartItem.query.count(), 1)

    def test_integrity_error_returns_json_and_rolls_back(self):
        with patch.object(db.session, 'commit', side_effect=IntegrityError('delete', {}, Exception('constraint'))):
            response = self.delete()
        self.assertEqual(response.status_code, 409)
        self.assertIn('error', response.get_json())
        self.assertIsNotNone(db.session.get(Product, 'trinity-001'))

    def test_requires_admin_and_handles_missing_product(self):
        self.assertEqual(self.client.delete('/api/admin/products/trinity-001').status_code, 401)
        response = self.client.delete('/api/admin/products/missing', headers=self.headers)
        self.assertEqual(response.status_code, 404)
        self.assertIn('error', response.get_json())


if __name__ == '__main__':
    unittest.main()
