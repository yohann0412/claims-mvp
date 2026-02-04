# Claims MVP

A medical claims management system built with Next.js 14, TypeScript, SQLite, and Tailwind CSS.

## Features

- **ERA Ingest**: Upload normalized JSON ERA data
- **Denial Mapping**: Automatic mapping of CARC codes to recommended actions
- **Claims Management**: View and manage claims with status tracking
- **Document Checklist**: Track required documents for each claim
- **Task Management**: Organize tasks by due date and completion status
- **Letter Generation**: Generate appeal letters using Handlebars templates
- **Settings**: Manage payers, templates, and denial codes

## Tech Stack

- **Frontend**: Next.js 14 (App Router) + TypeScript
- **Styling**: Tailwind CSS + shadcn/ui
- **Database**: SQLite with better-sqlite3
- **Forms**: react-hook-form + zod
- **Templates**: Handlebars
- **State Management**: Server actions + React state (no Zustand, no Redux)

## Getting Started

1. **Install dependencies**:

   ```bash
   npm install
   ```

2. **Run the development server**:

   ```bash
   npm run dev
   ```

3. **Open your browser** and navigate to `http://localhost:3000`

## Usage

### 1. Upload ERA Data

1. Navigate to `/upload`
2. Click "Load Sample Data" to populate with test data
3. Click "Upload ERA" to process the claim

### 2. View Claims

1. Navigate to `/claims` to see all processed claims
2. Click on a claim number to view detailed information
3. Generate appeal letters directly from the claim detail page

### 3. Manage Tasks

1. Navigate to `/tasks` to see all tasks grouped by due date
2. Tasks are automatically created based on denial mapping
3. Click "View Claim" to navigate to the related claim

### 4. Configure Settings

1. Navigate to `/settings` to manage:
   - Payers and their default appeal days
   - Letter templates for different appeal types
   - Denial codes and their mappings

## Sample Data

The application includes sample data with:

- **3 Payers**: Aetna, Blue Cross Blue Shield, Humana
- **3 Denial Codes**: CO-50 (not medically necessary), CO-16 (lacks information), CO-18 (duplicate claim)
- **1 Template**: First Level Appeal template

Use the sample JSON data in `sample-data.json` for testing:

```json
{
  "claim": {
    "claimNumber": "CLM001234",
    "dos": "2024-01-15",
    "billedCents": 25000,
    "allowedCents": 20000,
    "paidCents": 0,
    "status": "denied",
    "carcCodes": ["CO-50"],
    "rarcCodes": ["N386"],
    "cptCodes": ["99213"],
    "icd10Codes": ["Z00.00"]
  },
  "patient": {
    "firstName": "John",
    "lastName": "Doe",
    "dob": "1985-06-15",
    "memberId": "MEM123456789"
  },
  "payer": {
    "id": "aetna",
    "name": "Aetna"
  }
}
```

## Database Schema

The application uses SQLite with the following tables:

- `patients` - Patient information
- `payers` - Insurance payer details
- `claims` - Claim data and denial information
- `actions` - Recommended actions for claims
- `docs` - Required document checklists
- `tasks` - Action items and deadlines
- `logs` - Activity history
- `denial_codes` - CARC code mappings
- `templates` - Letter templates

## API Endpoints

- `POST /api/ingest/era` - Process ERA data and create claims
- `POST /api/claims/[id]/generate-letter` - Generate appeal letters

## Acceptance Test

1. Upload the sample JSON with CO-50 denial code
2. Verify the system creates:
   - A recommended "Medical necessity appeal" action
   - Required docs: LMN, progress_notes, guidelines
   - Tasks: review_denial, collect_docs, draft_letter, submit_appeal, follow_up
3. Generate an appeal letter and verify it contains claim details
4. Check that generated letters are saved to `/public/uploads/letters/`

## File Structure

```
src/
├── app/                    # Next.js app router pages
│   ├── api/               # API endpoints
│   ├── claims/            # Claims pages
│   ├── tasks/             # Tasks overview
│   ├── upload/            # ERA upload
│   └── settings/          # Configuration
├── components/            # React components
├── lib/                   # Utilities and database
└── public/               # Static files
    └── uploads/letters/   # Generated letters
```

## Development Notes

- The database is automatically created and initialized on first run
- Letter templates use Handlebars syntax for dynamic content
- All dates are stored as ISO strings in the database
- Generated letters are saved as `.txt` files in the public directory
