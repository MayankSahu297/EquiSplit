import express from 'express';
import cors from 'cors';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { sendWhatsAppMessage } from './whatsapp';

const app = express();
const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || 'supersecretkey123';

app.use(cors());
app.use(express.json());

// Auth Middleware
const authenticateToken = (req: any, res: any, next: any) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (token == null) return res.status(401).json({ error: 'Unauthorized' });

  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) return res.status(403).json({ error: 'Forbidden' });
    req.user = user;
    next();
  });
};

// =======================
// AUTH ROUTES
// =======================
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, name, phone } = req.body;
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) return res.status(400).json({ error: 'User already exists' });
    
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { email, password: hashedPassword, name, phone }
    });
    
    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET);
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, phone: user.phone } });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(400).json({ error: 'Invalid credentials' });
    
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) return res.status(400).json({ error: 'Invalid credentials' });
    
    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET);
    res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// =======================
// USER ROUTES
// =======================
app.get('/api/users/me', authenticateToken, async (req: any, res) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    res.json({ id: user?.id, name: user?.name, email: user?.email });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/users', authenticateToken, async (req: any, res) => {
  try {
    const users = await prisma.user.findMany({
      where: { id: { not: req.user.id } },
      select: { id: true, name: true, email: true }
    });
    res.json(users);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// =======================
// FRIEND ROUTES
// =======================
app.get('/api/friends', authenticateToken, async (req: any, res) => {
  try {
    const friends = await prisma.friend.findMany({
      where: {
        OR: [
          { user1Id: req.user.id },
          { user2Id: req.user.id }
        ]
      },
      include: {
        user1: { select: { id: true, name: true, email: true } },
        user2: { select: { id: true, name: true, email: true } }
      }
    });
    
    const friendList = friends.map(f => f.user1Id === req.user.id ? f.user2 : f.user1);
    res.json(friendList);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/friends', authenticateToken, async (req: any, res) => {
  try {
    const { friendId } = req.body;
    if (friendId === req.user.id) return res.status(400).json({ error: 'Cannot add yourself' });
    
    const existing = await prisma.friend.findFirst({
      where: {
        OR: [
          { user1Id: req.user.id, user2Id: friendId },
          { user1Id: friendId, user2Id: req.user.id }
        ]
      }
    });
    
    if (existing) return res.status(400).json({ error: 'Already friends' });
    
    const friend = await prisma.friend.create({
      data: { user1Id: req.user.id, user2Id: friendId }
    });
    res.json(friend);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// =======================
// GROUP ROUTES
// =======================
app.get('/api/groups', authenticateToken, async (req: any, res) => {
  try {
    const groups = await prisma.group.findMany({
      where: {
        members: { some: { userId: req.user.id } }
      },
      include: {
        members: { include: { user: { select: { id: true, name: true, email: true } } } }
      }
    });
    res.json(groups);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/groups', authenticateToken, async (req: any, res) => {
  try {
    const { name, description, memberIds } = req.body;
    
    const members = [req.user.id, ...(memberIds || [])].map(id => ({ userId: id }));
    
    const group = await prisma.group.create({
      data: {
        name,
        description,
        members: { create: members }
      },
      include: {
        members: { include: { user: { select: { id: true, name: true, email: true } } } }
      }
    });
    res.json(group);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/groups/:id', authenticateToken, async (req: any, res) => {
  try {
    const group = await prisma.group.findUnique({
      where: { id: parseInt(req.params.id) },
      include: {
        members: { include: { user: { select: { id: true, name: true, email: true } } } },
        expenses: {
          include: {
            paidBy: { select: { id: true, name: true } },
            participants: { include: { user: { select: { id: true, name: true } } } }
          },
          orderBy: { date: 'desc' }
        }
      }
    });
    res.json(group);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// =======================
// EXPENSE ROUTES
// =======================
app.post('/api/expenses', authenticateToken, async (req: any, res) => {
  try {
    const { description, amount, groupId, splitMethod, participants } = req.body;
    // participants is array of { userId, amountOwed }
    
    const expense = await prisma.expense.create({
      data: {
        description,
        amount,
        splitMethod,
        groupId: groupId || null,
        paidById: req.user.id,
        participants: {
          create: participants.map((p: any) => ({
            userId: p.userId,
            amountOwed: p.amountOwed
          }))
        }
      },
      include: {
        participants: {
          include: { user: true }
        },
        paidBy: true
      }
    });

    // Send WhatsApp Notifications asynchronously
    Promise.resolve().then(async () => {
      for (const p of expense.participants) {
        // Skip notifying the person who paid if they are also a participant
        if (p.userId === expense.paidById) continue;

        if (p.user.phone) {
          const msg = `Hi ${p.user.name},\n${expense.paidBy.name} added an expense in EquiSplit.\nTotal Amount: ₹${expense.amount.toFixed(2)}\nYour Share: ₹${p.amountOwed.toFixed(2)}\nDescription: ${expense.description}\nPlease check the app for full details.`;
          await sendWhatsAppMessage(p.user.phone, msg);
        }
      }
    }).catch(err => console.error('Error sending WhatsApp notifications:', err));

    res.json(expense);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/expenses', authenticateToken, async (req: any, res) => {
  try {
    const expenses = await prisma.expense.findMany({
      where: {
        OR: [
          { paidById: req.user.id },
          { participants: { some: { userId: req.user.id } } }
        ]
      },
      include: {
        paidBy: { select: { id: true, name: true } },
        group: { select: { id: true, name: true } },
        participants: { include: { user: { select: { id: true, name: true } } } }
      },
      orderBy: { date: 'desc' }
    });
    res.json(expenses);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/expenses/:id', authenticateToken, async (req: any, res) => {
  try {
    const expenseId = parseInt(req.params.id);
    const expense = await prisma.expense.findUnique({ where: { id: expenseId } });
    
    if (!expense) return res.status(404).json({ error: 'Expense not found' });
    if (expense.paidById !== req.user.id) {
      return res.status(403).json({ error: 'Only the payer can delete this expense' });
    }
    
    await prisma.expense.delete({ where: { id: expenseId } });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// =======================
// SETTLEMENT ROUTES
// =======================
app.post('/api/settlements', authenticateToken, async (req: any, res) => {
  try {
    const { payeeId, amount } = req.body;
    
    const settlement = await prisma.settlement.create({
      data: {
        payerId: req.user.id,
        payeeId,
        amount
      },
      include: {
        payer: true,
        payee: true
      }
    });

    // Send WhatsApp Notification asynchronously
    Promise.resolve().then(async () => {
      if (settlement.payee.phone) {
        const msg = `Hi ${settlement.payee.name},\n${settlement.payer.name} has settled ₹${settlement.amount.toFixed(2)} with you.\nYour balance has been updated.\nThank you!`;
        await sendWhatsAppMessage(settlement.payee.phone, msg);
      }
    }).catch(err => console.error('Error sending WhatsApp notifications:', err));

    res.json(settlement);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/settlements', authenticateToken, async (req: any, res) => {
  try {
    const settlements = await prisma.settlement.findMany({
      where: {
        OR: [
          { payerId: req.user.id },
          { payeeId: req.user.id }
        ]
      },
      include: {
        payer: { select: { id: true, name: true } },
        payee: { select: { id: true, name: true } }
      },
      orderBy: { date: 'desc' }
    });
    res.json(settlements);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// =======================
// DASHBOARD & BALANCE ALGORITHM
// =======================
app.get('/api/dashboard', authenticateToken, async (req: any, res) => {
  try {
    const userId = req.user.id;
    
    // Get all expenses paid by me
    const paidExpenses = await prisma.expense.findMany({
      where: { paidById: userId },
      include: { participants: true }
    });
    
    // Get all expenses I participated in but didn't pay
    const owedExpenses = await prisma.expenseParticipant.findMany({
      where: { userId, expense: { paidById: { not: userId } } },
      include: { expense: true }
    });
    
    // Get all settlements I paid
    const paidSettlements = await prisma.settlement.findMany({
      where: { payerId: userId }
    });
    
    // Get all settlements I received
    const receivedSettlements = await prisma.settlement.findMany({
      where: { payeeId: userId }
    });
    
    let totalOwedToMe = 0;
    let totalIOwe = 0;
    
    // Calculate how much others owe me from my paid expenses
    paidExpenses.forEach(exp => {
      exp.participants.forEach(p => {
        if (p.userId !== userId) {
          totalOwedToMe += p.amountOwed;
        }
      });
    });
    
    // Subtract settlements others paid me
    receivedSettlements.forEach(s => {
      totalOwedToMe -= s.amount;
    });
    
    // Calculate how much I owe others
    owedExpenses.forEach(p => {
      totalIOwe += p.amountOwed;
    });
    
    // Subtract settlements I paid
    paidSettlements.forEach(s => {
      totalIOwe -= s.amount;
    });
    
    const balance = totalOwedToMe - totalIOwe;
    
    res.json({
      totalBalance: balance,
      iOwe: totalIOwe,
      owedToMe: totalOwedToMe
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/balances', authenticateToken, async (req: any, res) => {
  try {
    const userId = req.user.id;
    // Net balance per user
    const balances: Record<number, number> = {};
    
    // 1. Expenses paid by me
    const paidExps = await prisma.expense.findMany({
      where: { paidById: userId },
      include: { participants: true }
    });
    
    paidExps.forEach(exp => {
      exp.participants.forEach(p => {
        if (p.userId !== userId) {
          balances[p.userId] = (balances[p.userId] || 0) + p.amountOwed;
        }
      });
    });
    
    // 2. Expenses I participated in (paid by others)
    const owedExps = await prisma.expenseParticipant.findMany({
      where: { userId },
      include: { expense: true }
    });
    
    owedExps.forEach(p => {
      if (p.expense.paidById !== userId) {
        balances[p.expense.paidById] = (balances[p.expense.paidById] || 0) - p.amountOwed;
      }
    });
    
    // 3. Settlements I paid
    const paidSetts = await prisma.settlement.findMany({ where: { payerId: userId } });
    paidSetts.forEach(s => {
      balances[s.payeeId] = (balances[s.payeeId] || 0) + s.amount;
    });
    
    // 4. Settlements I received
    const recSetts = await prisma.settlement.findMany({ where: { payeeId: userId } });
    recSetts.forEach(s => {
      balances[s.payerId] = (balances[s.payerId] || 0) - s.amount;
    });
    
    // Format response
    const users = await prisma.user.findMany({
      where: { id: { in: Object.keys(balances).map(Number) } },
      select: { id: true, name: true, email: true }
    });
    
    const result = Object.entries(balances)
      .filter(([_, amount]) => Math.abs(amount) > 0.01)
      .map(([id, amount]) => {
        const u = users.find(u => u.id === Number(id));
        return {
          user: u,
          amount
        };
      });
      
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});


const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
