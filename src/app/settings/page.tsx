import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import db, { initDatabase } from '@/lib/database';

// Initialize database
initDatabase();

interface Payer {
  id: string;
  name: string;
  phone: string;
  portal_url: string;
  default_appeal_days: number;
}

interface Template {
  id: string;
  name: string;
  type: string;
  content: string;
}

interface DenialCode {
  id: string;
  carc: string;
  label: string;
  typical_action: string;
  required_docs: string;
  notes: string;
}

async function getPayers(): Promise<Payer[]> {
  return db.prepare('SELECT * FROM payers ORDER BY name').all() as Payer[];
}

async function getTemplates(): Promise<Template[]> {
  return db.prepare('SELECT * FROM templates ORDER BY name').all() as Template[];
}

async function getDenialCodes(): Promise<DenialCode[]> {
  return db.prepare('SELECT * FROM denial_codes ORDER BY carc').all() as DenialCode[];
}

function parseJsonField(value: string | null): any {
  if (!value) return [];
  try {
    return JSON.parse(value);
  } catch {
    return [];
  }
}

export default async function SettingsPage() {
  const [payers, templates, denialCodes] = await Promise.all([
    getPayers(),
    getTemplates(),
    getDenialCodes()
  ]);

  return (
    <div className="container mx-auto py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="text-gray-600">Manage payers, templates, and denial codes</p>
      </div>

      <div className="space-y-6">
        {/* Payers Section */}
        <Card>
          <CardHeader>
            <CardTitle>Payers</CardTitle>
            <CardDescription>Insurance companies and their settings</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Portal URL</TableHead>
                  <TableHead>Default Appeal Days</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payers.map((payer) => (
                  <TableRow key={payer.id}>
                    <TableCell className="font-medium">{payer.name}</TableCell>
                    <TableCell>{payer.phone}</TableCell>
                    <TableCell>
                      {payer.portal_url ? (
                        <a 
                          href={payer.portal_url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:underline"
                        >
                          Portal
                        </a>
                      ) : (
                        '-'
                      )}
                    </TableCell>
                    <TableCell>{payer.default_appeal_days} days</TableCell>
                    <TableCell>
                      <Button variant="outline" size="sm">
                        Edit
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Templates Section */}
        <Card>
          <CardHeader>
            <CardTitle>Letter Templates</CardTitle>
            <CardDescription>Templates for generating appeal letters</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Preview</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {templates.map((template) => (
                  <TableRow key={template.id}>
                    <TableCell className="font-medium">{template.name}</TableCell>
                    <TableCell>
                      <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">
                        {template.type}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="max-w-md truncate text-sm text-gray-600">
                        {template.content.substring(0, 100)}...
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm">
                          Edit
                        </Button>
                        <Button variant="outline" size="sm">
                          Preview
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Denial Codes Section */}
        <Card>
          <CardHeader>
            <CardTitle>Denial Codes</CardTitle>
            <CardDescription>CARC codes and their mapping to actions</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>CARC Code</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Typical Action</TableHead>
                  <TableHead>Required Docs</TableHead>
                  <TableHead>Notes</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {denialCodes.map((code) => (
                  <TableRow key={code.id}>
                    <TableCell className="font-medium">
                      <span className="px-2 py-1 bg-red-100 text-red-800 rounded text-xs">
                        {code.carc}
                      </span>
                    </TableCell>
                    <TableCell>{code.label}</TableCell>
                    <TableCell>
                      <span className="px-2 py-1 bg-purple-100 text-purple-800 rounded text-xs">
                        {code.typical_action.replace('_', ' ')}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        {parseJsonField(code.required_docs).map((doc: string, index: number) => (
                          <span key={index} className="inline-block px-2 py-1 bg-gray-100 text-gray-800 rounded text-xs mr-1">
                            {doc.replace('_', ' ')}
                          </span>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="max-w-md text-sm text-gray-600">
                        {code.notes || '-'}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Button variant="outline" size="sm">
                        Edit
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Actions</CardTitle>
            <CardDescription>Manage your settings</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4">
              <Button>Add New Payer</Button>
              <Button>Add New Template</Button>
              <Button>Add Denial Code</Button>
              <Button variant="outline">Export Settings</Button>
              <Button variant="outline">Import Settings</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
