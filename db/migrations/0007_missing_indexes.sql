CREATE INDEX IF NOT EXISTS accounts_type_idx ON accounts(type);
CREATE INDEX IF NOT EXISTS subcategories_category_idx ON subcategories(category_id);
CREATE INDEX IF NOT EXISTS credit_card_bills_due_on_idx ON credit_card_bills(due_on);
CREATE INDEX IF NOT EXISTS card_installments_bill_idx ON card_installments(bill_id);
