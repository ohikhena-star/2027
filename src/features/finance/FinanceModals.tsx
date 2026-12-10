import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { Button, Input, Modal, Select, Textarea, useToast } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { dataClient } from '@/services/dataClient';
import type {
  FinanceCategory,
  FinanceScope,
  InvestmentEntryType,
  Project,
  SavingsGoal,
  SavingsGoalType,
  Transaction,
  TransactionStatus,
  TransactionType,
} from '@/types/domain';

const transactionSchema = z.object({
  type: z.enum(['income', 'expense']),
  categoryId: z.string().min(1, 'Select or create a category.'),
  projectId: z.string().nullable(),
  amount: z.coerce.number().positive('Amount must be greater than 0.'),
  status: z.enum(['expected', 'actual']),
  occurredOn: z.string().min(10, 'Choose a valid date.'),
  description: z.string().max(300),
});

interface TransactionModalProps {
  open: boolean;
  onClose: () => void;
  scope: FinanceScope;
  defaultDateIso: string;
  editingTransaction: Transaction | null;
  categories: FinanceCategory[];
  projects: Project[];
}

export function TransactionModal({
  open,
  onClose,
  scope,
  defaultDateIso,
  editingTransaction,
  categories,
  projects,
}: TransactionModalProps) {
  const { session } = useAuth();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const userId = session!.id;

  const [type, setType] = useState<TransactionType>('expense');
  const [categoryId, setCategoryId] = useState('');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [projectId, setProjectId] = useState('');
  const [amount, setAmount] = useState('');
  const [status, setStatus] = useState<TransactionStatus>('actual');
  const [occurredOn, setOccurredOn] = useState(defaultDateIso);
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const scopedCategories = categories.filter((c) => c.scope === scope && c.kind === type);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setNewCategoryName('');
    if (editingTransaction) {
      setType(editingTransaction.type);
      setCategoryId(editingTransaction.categoryId);
      setProjectId(editingTransaction.projectId ?? '');
      setAmount(String(editingTransaction.amount));
      setStatus(editingTransaction.status);
      setOccurredOn(editingTransaction.occurredOn);
      setDescription(editingTransaction.description);
    } else {
      setType('expense');
      const firstCat = categories.find((c) => c.scope === scope && c.kind === 'expense');
      setCategoryId(firstCat?.id ?? '');
      setProjectId('');
      setAmount('');
      setStatus('actual');
      setOccurredOn(defaultDateIso);
      setDescription('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editingTransaction?.id, scope, defaultDateIso]);

  useEffect(() => {
    if (!open || editingTransaction) return;
    const match = categories.find((c) => c.scope === scope && c.kind === type);
    if (!scopedCategories.some((c) => c.id === categoryId)) {
      setCategoryId(match?.id ?? '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type]);

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['transactions', userId] }),
      queryClient.invalidateQueries({ queryKey: ['financeCategories', userId] }),
    ]);
  };

  const addCategory = useMutation({
    mutationFn: (name: string) =>
      dataClient.createFinanceCategory(userId, { name, kind: type, scope }),
    onSuccess: async (created) => {
      await invalidate();
      setCategoryId(created.id);
      setNewCategoryName('');
      notify({ title: 'Category created', tone: 'success' });
    },
  });

  const saveTx = useMutation({
    mutationFn: (parsed: z.infer<typeof transactionSchema>) => {
      if (editingTransaction) {
        return dataClient.updateTransaction(userId, editingTransaction.id, {
          ...parsed,
          scope,
          projectId: scope === 'business' ? parsed.projectId : null,
        });
      }
      return dataClient.createTransaction(userId, {
        ...parsed,
        scope,
        projectId: scope === 'business' ? parsed.projectId : null,
      });
    },
    onSuccess: async () => {
      await invalidate();
      notify({ title: editingTransaction ? 'Transaction updated' : 'Transaction recorded', tone: 'success' });
      onClose();
    },
    onError: (err) => notify({ title: 'Unable to save transaction', description: err.message, tone: 'error' }),
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrors({});
    const parsed = transactionSchema.safeParse({
      type,
      categoryId,
      projectId: projectId || null,
      amount,
      status,
      occurredOn,
      description,
    });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        next[String(issue.path[0])] = issue.message;
      }
      setErrors(next);
      return;
    }
    saveTx.mutate(parsed.data);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingTransaction ? `Edit ${scope} transaction` : `Record ${scope} transaction`}
      description={
        scope === 'personal'
          ? 'Recorded strictly under Personal Finances.'
          : 'Recorded under Business Finances with optional project allocation.'
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="tx-form" loading={saveTx.isPending}>
            {editingTransaction ? 'Save Changes' : 'Record'}
          </Button>
        </>
      }
    >
      <form id="tx-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Type" value={type} onChange={(e) => setType(e.target.value as TransactionType)}>
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </Select>
          <Select
            label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value as TransactionStatus)}
          >
            <option value="actual">Actual</option>
            <option value="expected">Expected / Planned</option>
          </Select>
        </div>

        <div className="space-y-2">
          <Select
            label="Category"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            error={errors.categoryId}
            required
          >
            <option value="">Select category...</option>
            {scopedCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder={`New ${scope} ${type} category...`}
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              className="h-8 flex-1 rounded-control border border-line bg-canvas px-2.5 text-xs text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={!newCategoryName.trim()}
              onClick={() => addCategory.mutate(newCategoryName.trim())}
            >
              Add Category
            </Button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Amount"
            type="number"
            min="0"
            step="0.01"
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            error={errors.amount}
            required
          />
          <Input
            label="Date"
            type="date"
            value={occurredOn}
            onChange={(e) => setOccurredOn(e.target.value)}
            error={errors.occurredOn}
            required
          />
        </div>

        {scope === 'business' && (
          <Select
            label="Project (optional)"
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
          >
            <option value="">General Business</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
        )}

        <Textarea
          label="Description"
          placeholder="Notes or reference"
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </form>
    </Modal>
  );
}

export function BudgetModal({
  open,
  onClose,
  scope,
  year,
  month,
  categories,
}: {
  open: boolean;
  onClose: () => void;
  scope: FinanceScope;
  year: number;
  month: number;
  categories: FinanceCategory[];
}) {
  const { session } = useAuth();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const userId = session!.id;

  const expenseCategories = categories.filter((c) => c.scope === scope && c.kind === 'expense');
  const [categoryId, setCategoryId] = useState('');
  const [limitAmount, setLimitAmount] = useState('');

  useEffect(() => {
    if (!open) return;
    setCategoryId(expenseCategories[0]?.id ?? '');
    setLimitAmount('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, scope]);

  const mutation = useMutation({
    mutationFn: () =>
      dataClient.upsertMonthlyBudget(userId, {
        scope,
        categoryId,
        year,
        month,
        limitAmount: Number(limitAmount),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['monthlyBudgets', userId] });
      notify({ title: 'Monthly budget saved', tone: 'success' });
      onClose();
    },
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Set ${scope} budget`}
      description="Define a monthly spending limit for an expense category."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="budget-form"
            loading={mutation.isPending}
            disabled={!categoryId || Number(limitAmount) <= 0}
          >
            Save Budget
          </Button>
        </>
      }
    >
      <form
        id="budget-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!categoryId || Number(limitAmount) <= 0) return;
          mutation.mutate();
        }}
        className="space-y-4"
      >
        <Select
          label="Expense category"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          required
        >
          {expenseCategories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        <Input
          label="Monthly limit"
          type="number"
          min="1"
          step="1"
          placeholder="e.g. 50000"
          value={limitAmount}
          onChange={(e) => setLimitAmount(e.target.value)}
          required
        />
      </form>
    </Modal>
  );
}

export function SavingsGoalModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { session } = useAuth();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const userId = session!.id;

  const [name, setName] = useState('');
  const [goalType, setGoalType] = useState<SavingsGoalType>('savings');
  const [targetAmount, setTargetAmount] = useState('');
  const [targetDate, setTargetDate] = useState('');

  const mutation = useMutation({
    mutationFn: () =>
      dataClient.createSavingsGoal(userId, {
        name,
        goalType,
        targetAmount: Number(targetAmount),
        targetDate: targetDate || null,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['savingsGoals', userId] });
      notify({ title: 'Savings goal created', tone: 'success' });
      setName('');
      setTargetAmount('');
      setTargetDate('');
      onClose();
    },
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New Savings Goal"
      description="Track general savings, emergency funds, or independence targets."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="savings-goal-form"
            loading={mutation.isPending}
            disabled={!name.trim() || Number(targetAmount) <= 0}
          >
            Create Goal
          </Button>
        </>
      }
    >
      <form
        id="savings-goal-form"
        onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate();
        }}
        className="space-y-4"
      >
        <Input
          label="Goal name"
          placeholder="e.g. Emergency Fund"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Goal type"
            value={goalType}
            onChange={(e) => setGoalType(e.target.value as SavingsGoalType)}
          >
            <option value="savings">General Savings</option>
            <option value="emergency_fund">Emergency Fund</option>
            <option value="independence">Independence Fund</option>
          </Select>
          <Input
            label="Target amount"
            type="number"
            min="1"
            value={targetAmount}
            onChange={(e) => setTargetAmount(e.target.value)}
            required
          />
        </div>
        <Input
          label="Target date (optional)"
          type="date"
          value={targetDate}
          onChange={(e) => setTargetDate(e.target.value)}
        />
      </form>
    </Modal>
  );
}

export function SavingsContributionModal({
  goal,
  defaultDateIso,
  onClose,
}: {
  goal: SavingsGoal | null;
  defaultDateIso: string;
  onClose: () => void;
}) {
  const { session } = useAuth();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const userId = session!.id;

  const [amount, setAmount] = useState('');
  const [contributedOn, setContributedOn] = useState(defaultDateIso);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (goal) {
      setAmount('');
      setContributedOn(defaultDateIso);
      setNotes('');
    }
  }, [goal, defaultDateIso]);

  const mutation = useMutation({
    mutationFn: () =>
      dataClient.createSavingsContribution(userId, {
        savingsGoalId: goal!.id,
        amount: Number(amount),
        contributedOn,
        notes,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['savingsContributions', userId] });
      notify({ title: 'Contribution recorded', tone: 'success' });
      onClose();
    },
  });

  return (
    <Modal
      open={Boolean(goal)}
      onClose={onClose}
      title={`Contribute to ${goal?.name ?? ''}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="contrib-form"
            loading={mutation.isPending}
            disabled={Number(amount) <= 0}
          >
            Add Contribution
          </Button>
        </>
      }
    >
      <form
        id="contrib-form"
        onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate();
        }}
        className="space-y-4"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Amount"
            type="number"
            min="1"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
          <Input
            label="Date"
            type="date"
            value={contributedOn}
            onChange={(e) => setContributedOn(e.target.value)}
            required
          />
        </div>
        <Input
          label="Notes (optional)"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </form>
    </Modal>
  );
}

export function InvestmentModal({
  open,
  onClose,
  defaultDateIso,
  projects,
}: {
  open: boolean;
  onClose: () => void;
  defaultDateIso: string;
  projects: Project[];
}) {
  const { session } = useAuth();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const userId = session!.id;

  const [entryType, setEntryType] = useState<InvestmentEntryType>('investment');
  const [projectId, setProjectId] = useState('');
  const [name, setName] = useState('');
  const [allocationCategory, setAllocationCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [allocatedOn, setAllocatedOn] = useState(defaultDateIso);
  const [notes, setNotes] = useState('');

  const mutation = useMutation({
    mutationFn: () =>
      dataClient.createInvestmentOrFunding(userId, {
        entryType,
        projectId: entryType === 'project_funding' && projectId ? projectId : null,
        name,
        allocationCategory,
        amount: Number(amount),
        allocatedOn,
        notes,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['investmentsAndFunding', userId] });
      notify({ title: 'Allocation recorded', tone: 'success' });
      setName('');
      setAmount('');
      setNotes('');
      onClose();
    },
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Record Investment or Project Funding"
      description="Track personal investment allocations or allocate capital to individual projects."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="invest-form"
            loading={mutation.isPending}
            disabled={!name.trim() || Number(amount) <= 0}
          >
            Save Allocation
          </Button>
        </>
      }
    >
      <form
        id="invest-form"
        onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate();
        }}
        className="space-y-4"
      >
        <Select
          label="Allocation type"
          value={entryType}
          onChange={(e) => setEntryType(e.target.value as InvestmentEntryType)}
        >
          <option value="investment">Investment Allocation</option>
          <option value="project_funding">Project Funding</option>
        </Select>

        {entryType === 'project_funding' && (
          <Select
            label="Target project"
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            required
          >
            <option value="">Select project...</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
        )}

        <Input
          label="Title / Asset"
          placeholder={entryType === 'project_funding' ? 'e.g. Cake truck deposit' : 'e.g. Index fund / Treasury bill'}
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />

        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label="Allocation tag"
            placeholder="e.g. Equities / CapEx"
            value={allocationCategory}
            onChange={(e) => setAllocationCategory(e.target.value)}
          />
          <Input
            label="Amount"
            type="number"
            min="1"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
          <Input
            label="Date"
            type="date"
            value={allocatedOn}
            onChange={(e) => setAllocatedOn(e.target.value)}
            required
          />
        </div>

        <Textarea label="Notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </form>
    </Modal>
  );
}
