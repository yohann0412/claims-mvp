import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.join(process.cwd(), 'claims.db');
const db = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Initialize database tables
export function initDatabase() {
  // Patients table
  db.exec(`
    CREATE TABLE IF NOT EXISTS patients (
      id TEXT PRIMARY KEY,
      first_name TEXT,
      last_name TEXT,
      dob TEXT,
      member_id TEXT,
      payer_id TEXT
    )
  `);

  // Payers table
  db.exec(`
    CREATE TABLE IF NOT EXISTS payers (
      id TEXT PRIMARY KEY,
      name TEXT,
      phone TEXT,
      portal_url TEXT,
      default_appeal_days INTEGER
    )
  `);

  // Claims table
  db.exec(`
    CREATE TABLE IF NOT EXISTS claims (
      id TEXT PRIMARY KEY,
      claim_number TEXT,
      dos TEXT,
      billed_cents INTEGER,
      allowed_cents INTEGER,
      paid_cents INTEGER,
      status TEXT,
      carc_codes TEXT,   -- JSON string
      rarc_codes TEXT,   -- JSON string
      cpt_codes TEXT,    -- JSON string
      icd10_codes TEXT,  -- JSON string
      era_raw TEXT,
      normalized TEXT,   -- JSON string
      patient_id TEXT,
      payer_id TEXT,
      FOREIGN KEY (patient_id) REFERENCES patients(id),
      FOREIGN KEY (payer_id) REFERENCES payers(id)
    )
  `);

  // Actions table
  db.exec(`
    CREATE TABLE IF NOT EXISTS actions (
      id TEXT PRIMARY KEY,
      claim_id TEXT,
      kind TEXT,
      reason TEXT,
      due_date TEXT,
      status TEXT,
      FOREIGN KEY (claim_id) REFERENCES claims(id)
    )
  `);

  // Docs table
  db.exec(`
    CREATE TABLE IF NOT EXISTS docs (
      id TEXT PRIMARY KEY,
      claim_id TEXT,
      kind TEXT,
      required BOOLEAN,
      received BOOLEAN,
      file_path TEXT,
      notes TEXT,
      FOREIGN KEY (claim_id) REFERENCES claims(id)
    )
  `);

  // Tasks table
  db.exec(`
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      claim_id TEXT,
      kind TEXT,
      due_date TEXT,
      completed BOOLEAN,
      FOREIGN KEY (claim_id) REFERENCES claims(id)
    )
  `);

  // Logs table
  db.exec(`
    CREATE TABLE IF NOT EXISTS logs (
      id TEXT PRIMARY KEY,
      claim_id TEXT,
      summary TEXT,
      ref_number TEXT,
      sla_date TEXT,
      FOREIGN KEY (claim_id) REFERENCES claims(id)
    )
  `);

  // Denial codes table
  db.exec(`
    CREATE TABLE IF NOT EXISTS denial_codes (
      id TEXT PRIMARY KEY,
      carc TEXT,
      label TEXT,
      typical_action TEXT,
      required_docs TEXT, -- JSON string
      notes TEXT
    )
  `);

  // Templates table
  db.exec(`
    CREATE TABLE IF NOT EXISTS templates (
      id TEXT PRIMARY KEY,
      name TEXT,
      type TEXT,
      content TEXT
    )
  `);

  // Insert some default data
  insertDefaultData();
}

function insertDefaultData() {
  // Insert default payers
  const insertPayer = db.prepare(`
    INSERT OR IGNORE INTO payers (id, name, phone, portal_url, default_appeal_days)
    VALUES (?, ?, ?, ?, ?)
  `);

  insertPayer.run('aetna', 'Aetna', '1-800-872-3862', 'https://www.aetna.com/provider', 60);
  insertPayer.run('bcbs', 'Blue Cross Blue Shield', '1-800-676-2583', 'https://www.bcbs.com/provider', 60);
  insertPayer.run('humana', 'Humana', '1-800-457-4708', 'https://www.humana.com/provider', 60);

  // Insert default denial codes
  const insertDenialCode = db.prepare(`
    INSERT OR IGNORE INTO denial_codes (id, carc, label, typical_action, required_docs, notes)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  insertDenialCode.run('co-50', 'CO-50', 'Not medically necessary', 'appeal_1', '["LMN", "progress_notes", "guidelines"]', 'Requires letter of medical necessity');
  insertDenialCode.run('co-16', 'CO-16', 'Claim lacks information', 'reconsideration', '["referral", "progress_notes", "auth"]', 'Submit missing documentation');
  insertDenialCode.run('co-18', 'CO-18', 'Exact duplicate claim', 'correction', '["original_claim"]', 'Void duplicate and resubmit corrected');

  // Insert default templates
  const insertTemplate = db.prepare(`
    INSERT OR IGNORE INTO templates (id, name, type, content)
    VALUES (?, ?, ?, ?)
  `);

  const appealTemplate = `Provider: {{provider.name}} (NPI {{provider.npi}})
Payer: {{payer.name}}
Patient: {{patient.lastName}}, {{patient.firstName}} (DOB {{patient.dob}})
Claim #: {{claim.claimNumber}}  DOS: {{claim.dos}}

Subject: Appeal for Claim {{claim.claimNumber}}

We request review of the denial {{claim.carcCodes}}. Attached are {{docsList}} addressing the payer's rationale.

Please reprocess this claim and issue payment per contract.

Sincerely,
{{provider.signer}}`;

  insertTemplate.run('appeal_1', 'First Level Appeal', 'appeal', appealTemplate);
}

export default db;
