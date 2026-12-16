CREATE TABLE IF NOT EXISTS septic_leads(id INTEGER PRIMARY KEY, created TEXT NOT NULL, zip TEXT, service TEXT, urgency TEXT, name TEXT, phone TEXT, email TEXT, notes TEXT, state TEXT, fips TEXT, county_name TEXT, covered INT DEFAULT 0, source_page TEXT, consent INT DEFAULT 0, consent_text TEXT, ip_hash TEXT, ua TEXT, status TEXT DEFAULT 'new');
CREATE INDEX IF NOT EXISTS ix_leads_created ON septic_leads(created);
CREATE INDEX IF NOT EXISTS ix_leads_ip ON septic_leads(ip_hash, created);
CREATE TABLE IF NOT EXISTS pro_inquiries(id INTEGER PRIMARY KEY, created TEXT NOT NULL, company TEXT, license_no TEXT, state TEXT, counties TEXT, contact_name TEXT, phone TEXT, email TEXT, website TEXT, interest TEXT, message TEXT, company_ref TEXT, source_page TEXT, consent INT DEFAULT 0, ip_hash TEXT, status TEXT DEFAULT 'new');
CREATE INDEX IF NOT EXISTS ix_pro_created ON pro_inquiries(created);
CREATE INDEX IF NOT EXISTS ix_pro_ip ON pro_inquiries(ip_hash, created);
