'use client';

import { useEffect, useMemo, useState } from 'react';

type TransactionType = 'INCOME' | 'EXPENSE';

interface Transaction {
  id: string;
  description: string;
  amount: string | number;
  type: TransactionType;
  category: string;
  date: string;
}

const CATEGORIES = [
  'Alimentação',
  'Moradia',
  'Transporte',
  'Saúde',
  'Lazer',
  'Salário',
  'Freelance',
  'Geral',
];

function formatCurrency(value: number) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

function formatDate(dateString: string) {
  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) return dateString;
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}

export default function HomePage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Estados do formulário
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<TransactionType>('EXPENSE');
  const [category, setCategory] = useState('Alimentação');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);

  async function loadTransactions() {
    try {
      setError(null);
      const res = await fetch('/api/transactions', { cache: 'no-store' });
      if (!res.ok) {
        throw new Error('Não foi possível carregar as transações.');
      }
      const data: Transaction[] = await res.json();
      setTransactions(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar dados.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTransactions();
  }, []);

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const numericAmount = Number(amount);
    if (!description.trim() || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Informe uma descrição e um valor maior que zero.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: description.trim(),
          amount: numericAmount,
          type,
          category,
          date,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erro ao salvar transação.');
      }

      setTransactions((prev) => [data, ...prev]);
      setDescription('');
      setAmount('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao enviar formulário.');
    } finally {
      setSubmitting(false);
    }
  }

  const summary = useMemo(() => {
    return transactions.reduce(
      (acc, item) => {
        const val = Math.abs(Number(item.amount) || 0);
        if (item.type === 'INCOME') {
          acc.income += val;
        } else {
          acc.expense += val;
        }
        acc.balance = acc.income - acc.expense;
        return acc;
      },
      { income: 0, expense: 0, balance: 0 }
    );
  }, [transactions]);

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Cabeçalho */}
        <header className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Gestão de Gastos Pessoais
            </h1>
            <p className="text-sm text-slate-600">
              Controle de entradas, saídas e saldo com API Node.js e PostgreSQL no Neon.
            </p>
          </div>
        </header>

        {/* Cards de Resumo */}
        <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <p className="text-sm font-medium text-slate-500">Entradas</p>
            <p className="mt-2 text-2xl font-bold text-emerald-600">
              {formatCurrency(summary.income)}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <p className="text-sm font-medium text-slate-500">Saídas</p>
            <p className="mt-2 text-2xl font-bold text-rose-600">
              {formatCurrency(summary.expense)}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <p className="text-sm font-medium text-slate-500">Saldo Atual</p>
            <p
              className={`mt-2 text-2xl font-bold ${
                summary.balance >= 0 ? 'text-slate-900' : 'text-rose-600'
              }`}
            >
              {formatCurrency(summary.balance)}
            </p>
          </div>
        </section>

        {/* Layout principal: Formulário + Histórico */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Formulário de Nova Transação */}
          <section className="lg:col-span-5">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
              <h2 className="mb-4 text-lg font-semibold">Nova Movimentação</h2>

              {error && (
                <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Tipo
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setType('EXPENSE')}
                      className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
                        type === 'EXPENSE'
                          ? 'border-rose-600 bg-rose-50 text-rose-700'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      Saída (Gasto)
                    </button>
                    <button
                      type="button"
                      onClick={() => setType('INCOME')}
                      className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
                        type === 'INCOME'
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      Entrada
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="description"
                    className="mb-1 block text-sm font-medium text-slate-700"
                  >
                    Descrição
                  </label>
                  <input
                    id="description"
                    type="text"
                    required
                    placeholder="Ex.: Supermercado, Aluguel, Salário..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="amount"
                      className="mb-1 block text-sm font-medium text-slate-700"
                    >
                      Valor (R$)
                    </label>
                    <input
                      id="amount"
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      placeholder="0,00"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="date"
                      className="mb-1 block text-sm font-medium text-slate-700"
                    >
                      Data
                    </label>
                    <input
                      id="date"
                      type="date"
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="category"
                    className="mb-1 block text-sm font-medium text-slate-700"
                  >
                    Categoria
                  </label>
                  <select
                    id="category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? 'Salvando...' : 'Adicionar Transação'}
                </button>
              </form>
            </div>
          </section>

          {/* Lista de Transações */}
          <section className="lg:col-span-7">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-semibold">Histórico de Movimentações</h2>
                <span className="text-xs font-medium text-slate-500">
                  {transactions.length}{' '}
                  {transactions.length === 1 ? 'registro' : 'registros'}
                </span>
              </div>

              {loading ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  Carregando movimentações...
                </p>
              ) : transactions.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  Nenhuma movimentação cadastrada ainda. Use o formulário ao lado para começar.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {transactions.map((item) => {
                    const isIncome = item.type === 'INCOME';
                    const numAmount = Math.abs(Number(item.amount) || 0);

                    return (
                      <li
                        key={item.id}
                        className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-900">
                            {item.description}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                              {item.category}
                            </span>
                            <span>{formatDate(item.date)}</span>
                          </div>
                        </div>

                        <span
                          className={`text-sm font-semibold sm:text-base ${
                            isIncome ? 'text-emerald-600' : 'text-rose-600'
                          }`}
                        >
                          {isIncome ? '+' : '-'} {formatCurrency(numAmount)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}