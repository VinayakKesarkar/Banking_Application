CREATE TABLE transactions (
  txid VARCHAR(36) PRIMARY KEY,
  from_uid VARCHAR(36),
  to_uid VARCHAR(36),
  amount DECIMAL(12,2),
  type VARCHAR(20),
  status VARCHAR(20),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
