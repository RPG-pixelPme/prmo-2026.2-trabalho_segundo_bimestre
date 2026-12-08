import { NextResponse } from 'next/server';
import { db } from '@/prisma/db';

export async function GET() {
  try {
    const transactions = await db.orm.public.Transaction.select(
      'id',
      'description',
      'amount',
      'type',
      'category',
      'date',
      'createdAt'
    ).all();

    const ordered = [...transactions].sort(
      (a, b) => new Date(String(b.date)).getTime() - new Date(String(a.date)).getTime()
    );

    return NextResponse.json(ordered);
  } catch (error) {
    console.error('Erro ao buscar transações:', error);
    return NextResponse.json(
      { error: 'Falha ao carregar transações' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { description, amount, type, category, date } = body;

    const parsedAmount = Number(amount);
    if (!description || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      return NextResponse.json(
        { error: 'Descrição e valor positivo são obrigatórios' },
        { status: 400 }
      );
    }

    if (type !== 'INCOME' && type !== 'EXPENSE') {
      return NextResponse.json(
        { error: 'Tipo inválido (use INCOME ou EXPENSE)' },
        { status: 400 }
      );
    }

    const created = await db.orm.public.Transaction.create({
      description: String(description).trim(),
      amount: parsedAmount.toFixed(2),
      type,
      category: category ? String(category).trim() : 'Geral',
      date: date ? new Date(date) : new Date(),
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    console.error('Erro ao criar transação:', error);
    return NextResponse.json(
      { error: 'Falha ao salvar transação' },
      { status: 500 }
    );
  }
}