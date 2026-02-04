import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import db, { initDatabase } from '@/lib/database';

// Initialize database
initDatabase();

interface TaskWithDetails {
  id: string;
  claim_id: string;
  kind: string;
  due_date: string;
  completed: boolean;
  claim_number: string;
  patient_first_name: string;
  patient_last_name: string;
  payer_name: string;
}

async function getTasks(): Promise<TaskWithDetails[]> {
  const query = `
    SELECT 
      t.*,
      c.claim_number,
      p.first_name as patient_first_name,
      p.last_name as patient_last_name,
      py.name as payer_name
    FROM tasks t
    LEFT JOIN claims c ON t.claim_id = c.id
    LEFT JOIN patients p ON c.patient_id = p.id
    LEFT JOIN payers py ON c.payer_id = py.id
    ORDER BY t.completed ASC, t.due_date ASC
  `;
  
  return db.prepare(query).all() as TaskWithDetails[];
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString();
}

function isOverdue(dateString: string): boolean {
  return new Date(dateString) < new Date();
}

function groupTasksByDate(tasks: TaskWithDetails[]) {
  const today = new Date().toDateString();
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toDateString();
  
  const groups = {
    overdue: [] as TaskWithDetails[],
    today: [] as TaskWithDetails[],
    tomorrow: [] as TaskWithDetails[],
    upcoming: [] as TaskWithDetails[],
    completed: [] as TaskWithDetails[]
  };

  tasks.forEach(task => {
    if (task.completed) {
      groups.completed.push(task);
    } else {
      const taskDate = new Date(task.due_date).toDateString();
      
      if (isOverdue(task.due_date)) {
        groups.overdue.push(task);
      } else if (taskDate === today) {
        groups.today.push(task);
      } else if (taskDate === tomorrow) {
        groups.tomorrow.push(task);
      } else {
        groups.upcoming.push(task);
      }
    }
  });

  return groups;
}

export default async function TasksPage() {
  const tasks = await getTasks();
  const groupedTasks = groupTasksByDate(tasks);

  const TaskGroup = ({ title, tasks, variant = 'default' }: { 
    title: string; 
    tasks: TaskWithDetails[]; 
    variant?: 'overdue' | 'today' | 'default' 
  }) => {
    if (tasks.length === 0) return null;

    const borderColor = variant === 'overdue' ? 'border-red-200' : 
                       variant === 'today' ? 'border-yellow-200' : 
                       'border-gray-200';
    
    const headerColor = variant === 'overdue' ? 'text-red-800' : 
                       variant === 'today' ? 'text-yellow-800' : 
                       'text-gray-800';

    return (
      <Card className={`${borderColor}`}>
        <CardHeader>
          <CardTitle className={headerColor}>{title} ({tasks.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {tasks.map((task) => (
              <div key={task.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50">
                <div className="flex items-center gap-3">
                  <input 
                    type="checkbox" 
                    checked={task.completed}
                    readOnly
                    className="h-4 w-4"
                  />
                  <div>
                    <p className={`font-medium ${task.completed ? 'line-through text-gray-500' : ''}`}>
                      {task.kind.replace('_', ' ')}
                    </p>
                    <p className="text-sm text-gray-600">
                      Claim {task.claim_number} • {task.patient_first_name} {task.patient_last_name} • {task.payer_name}
                    </p>
                    <p className={`text-xs ${isOverdue(task.due_date) && !task.completed ? 'text-red-600' : 'text-gray-500'}`}>
                      Due: {formatDate(task.due_date)}
                    </p>
                  </div>
                </div>
                <Link href={`/claims/${task.claim_id}`}>
                  <Button variant="outline" size="sm">
                    View Claim
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="container mx-auto py-8">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">Tasks</h1>
          <p className="text-gray-600">Track and manage all claim-related tasks</p>
        </div>
        <Link href="/claims">
          <Button>View Claims</Button>
        </Link>
      </div>

      {tasks.length === 0 ? (
        <Card>
          <CardContent className="text-center py-8">
            <p className="text-gray-500">No tasks found. Process some claims to generate tasks.</p>
            <Link href="/upload">
              <Button className="mt-4">Upload ERA</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          <TaskGroup title="Overdue" tasks={groupedTasks.overdue} variant="overdue" />
          <TaskGroup title="Due Today" tasks={groupedTasks.today} variant="today" />
          <TaskGroup title="Due Tomorrow" tasks={groupedTasks.tomorrow} />
          <TaskGroup title="Upcoming" tasks={groupedTasks.upcoming} />
          <TaskGroup title="Completed" tasks={groupedTasks.completed} />
        </div>
      )}

      {/* Task Summary */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Task Summary</CardTitle>
          <CardDescription>Overview of all tasks</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">{groupedTasks.overdue.length}</div>
              <div className="text-sm text-gray-600">Overdue</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-600">{groupedTasks.today.length}</div>
              <div className="text-sm text-gray-600">Today</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{groupedTasks.tomorrow.length}</div>
              <div className="text-sm text-gray-600">Tomorrow</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-600">{groupedTasks.upcoming.length}</div>
              <div className="text-sm text-gray-600">Upcoming</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{groupedTasks.completed.length}</div>
              <div className="text-sm text-gray-600">Completed</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
