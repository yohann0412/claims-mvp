import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import Handlebars from 'handlebars';
import db, { initDatabase } from '@/lib/database';
import { parseJsonField } from '@/lib/utils/database-utils';

// Initialize database
initDatabase();

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: claimId } = await params;

    // Get claim details with related data
    const claimQuery = `
      SELECT 
        c.*,
        p.first_name as patient_first_name,
        p.last_name as patient_last_name,
        p.dob as patient_dob,
        p.member_id as patient_member_id,
        py.name as payer_name,
        py.phone as payer_phone,
        a.kind as action_kind,
        a.reason as action_reason
      FROM claims c
      LEFT JOIN patients p ON c.patient_id = p.id
      LEFT JOIN payers py ON c.payer_id = py.id
      LEFT JOIN actions a ON c.id = a.claim_id
      WHERE c.id = ?
    `;

    const claim = db.prepare(claimQuery).get(claimId) as any;

    if (!claim) {
      return NextResponse.json(
        { success: false, message: 'Claim not found' },
        { status: 404 }
      );
    }

    // Get required docs for this claim
    const docsQuery = `
      SELECT kind, required, received
      FROM docs
      WHERE claim_id = ? AND required = 1
    `;
    const docs = db.prepare(docsQuery).all(claimId) as Array<{ kind: string; required: boolean; received: boolean }>;

    // Get template based on action kind
    const templateQuery = `
      SELECT content
      FROM templates
      WHERE type = 'appeal' OR name = ?
      ORDER BY CASE WHEN name = ? THEN 0 ELSE 1 END
      LIMIT 1
    `;
    const template = db.prepare(templateQuery).get(claim.action_kind, claim.action_kind) as { content: string } | undefined;

    if (!template) {
      return NextResponse.json(
        { success: false, message: 'Template not found' },
        { status: 404 }
      );
    }

    // Prepare data for template
    const templateData = {
      provider: {
        name: 'Medical Practice Group',
        npi: '1234567890',
        signer: 'Dr. Jane Smith, MD'
      },
      payer: {
        name: claim.payer_name,
        phone: claim.payer_phone
      },
      patient: {
        firstName: claim.patient_first_name,
        lastName: claim.patient_last_name,
        dob: claim.patient_dob,
        memberId: claim.patient_member_id
      },
      claim: {
        claimNumber: claim.claim_number,
        dos: claim.dos,
        carcCodes: parseJsonField(claim.carc_codes)?.join(', ') || '',
        rarcCodes: parseJsonField(claim.rarc_codes)?.join(', ') || '',
        cptCodes: parseJsonField(claim.cpt_codes)?.join(', ') || '',
        icd10Codes: parseJsonField(claim.icd10_codes)?.join(', ') || '',
        billedAmount: (claim.billed_cents / 100).toFixed(2),
        allowedAmount: (claim.allowed_cents / 100).toFixed(2),
        paidAmount: (claim.paid_cents / 100).toFixed(2)
      },
      docsList: docs.map(doc => doc.kind.replace('_', ' ')).join(', '),
      reason: claim.action_reason
    };

    // Compile and render template
    const compiledTemplate = Handlebars.compile(template.content);
    const letter = compiledTemplate(templateData);

    // Save letter to file
    const fileName = `${claimId}.txt`;
    const filePath = path.join(process.cwd(), 'public', 'uploads', 'letters', fileName);
    
    fs.writeFileSync(filePath, letter);

    return NextResponse.json({
      success: true,
      message: 'Letter generated successfully',
      data: {
        fileName,
        filePath: `/uploads/letters/${fileName}`,
        content: letter
      }
    });
  } catch (error) {
    console.error('Error generating letter:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to generate letter', error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
