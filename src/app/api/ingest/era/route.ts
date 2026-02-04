import { NextRequest, NextResponse } from 'next/server';
import db, { initDatabase } from '@/lib/database';
import { mapDenial, getTasksForDenial } from '@/lib/mapDenial';
import { generateId, formatDate, stringifyJsonField, parseJsonField } from '@/lib/utils/database-utils';

// Initialize database on first run
initDatabase();

interface NormalizedERA {
  claim: {
    claimNumber: string;
    dos: string;
    billedCents: number;
    allowedCents: number;
    paidCents: number;
    status: string;
    carcCodes: string[];
    rarcCodes: string[];
    cptCodes: string[];
    icd10Codes: string[];
  };
  patient: {
    firstName: string;
    lastName: string;
    dob: string;
    memberId: string;
  };
  payer: {
    id: string;
    name: string;
  };
  eraRaw?: string;
}

export async function POST(request: NextRequest) {
  try {
    const normalizedData: NormalizedERA = await request.json();

    // Begin transaction
    const transaction = db.transaction((data: NormalizedERA) => {
      // Insert or update patient
      const patientId = generateId();
      const insertPatient = db.prepare(`
        INSERT OR REPLACE INTO patients (id, first_name, last_name, dob, member_id, payer_id)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      insertPatient.run(
        patientId,
        data.patient.firstName,
        data.patient.lastName,
        data.patient.dob,
        data.patient.memberId,
        data.payer.id
      );

      // Insert claim
      const claimId = generateId();
      const insertClaim = db.prepare(`
        INSERT INTO claims (
          id, claim_number, dos, billed_cents, allowed_cents, paid_cents, status,
          carc_codes, rarc_codes, cpt_codes, icd10_codes, era_raw, normalized,
          patient_id, payer_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      insertClaim.run(
        claimId,
        data.claim.claimNumber,
        data.claim.dos,
        data.claim.billedCents,
        data.claim.allowedCents,
        data.claim.paidCents,
        data.claim.status,
        stringifyJsonField(data.claim.carcCodes),
        stringifyJsonField(data.claim.rarcCodes),
        stringifyJsonField(data.claim.cptCodes),
        stringifyJsonField(data.claim.icd10Codes),
        data.eraRaw || '',
        JSON.stringify(data),
        patientId,
        data.payer.id
      );

      // Get payer default appeal days
      const payer = db.prepare('SELECT default_appeal_days FROM payers WHERE id = ?').get(data.payer.id) as { default_appeal_days: number } | undefined;
      const defaultDays = payer?.default_appeal_days || 60;

      // Map denial and create action
      const mapping = mapDenial(data.claim.carcCodes, defaultDays);
      const actionId = generateId();
      const insertAction = db.prepare(`
        INSERT INTO actions (id, claim_id, kind, reason, due_date, status)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      insertAction.run(
        actionId,
        claimId,
        mapping.kind,
        mapping.reason,
        formatDate(mapping.dueDate),
        'pending'
      );

      // Create required docs
      const insertDoc = db.prepare(`
        INSERT INTO docs (id, claim_id, kind, required, received, file_path, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      mapping.requiredDocs.forEach(docType => {
        insertDoc.run(
          generateId(),
          claimId,
          docType,
          1, // true as integer
          0, // false as integer
          null,
          ''
        );
      });

      // Create tasks
      const tasks = getTasksForDenial(mapping);
      const insertTask = db.prepare(`
        INSERT INTO tasks (id, claim_id, kind, due_date, completed)
        VALUES (?, ?, ?, ?, ?)
      `);
      tasks.forEach(task => {
        insertTask.run(
          generateId(),
          claimId,
          task.kind,
          formatDate(task.dueDate),
          0 // false as integer
        );
      });

      // Create initial log entry
      const insertLog = db.prepare(`
        INSERT INTO logs (id, claim_id, summary, ref_number, sla_date)
        VALUES (?, ?, ?, ?, ?)
      `);
      insertLog.run(
        generateId(),
        claimId,
        `Claim ${data.claim.claimNumber} processed. Recommended action: ${mapping.reason}`,
        data.claim.claimNumber,
        formatDate(mapping.dueDate)
      );

      return { claimId, patientId, actionId };
    });

    const result = transaction(normalizedData);

    return NextResponse.json({
      success: true,
      message: 'ERA processed successfully',
      data: result
    });
  } catch (error) {
    console.error('Error processing ERA:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to process ERA', error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
