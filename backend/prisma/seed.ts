import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

/**
 * Development seed data.
 *
 * Gives a reviewer something to look at immediately: one admin, one ordinary
 * user, and a spread of events covering every category, a sold-out event and
 * one that has already started, so the disabled-button states are visible
 * without having to create data by hand.
 *
 * Safe to run repeatedly - every record is upserted on a natural key.
 */

const prisma = new PrismaClient();

const DEMO_PASSWORD = 'Password123!';

function daysFromNow(days: number): Date {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

async function main(): Promise<void> {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      name: 'Aditi Admin',
      role: 'ADMIN',
      passwordHash,
    },
  });

  const user = await prisma.user.upsert({
    where: { email: 'user@example.com' },
    update: {},
    create: {
      email: 'user@example.com',
      name: 'Rohan User',
      role: 'USER',
      passwordHash,
    },
  });

  const events = [
    {
      eventCode: 'CONCERT-001',
      name: 'Coldplay: Music of the Spheres',
      venue: 'DY Patil Stadium, Navi Mumbai',
      category: 'CONCERT',
      dateTime: daysFromNow(45),
      ticketPriceMinor: 450000,
      seatsAvailable: 2500,
    },
    {
      eventCode: 'CONCERT-002',
      name: 'Arijit Singh Live',
      venue: 'JLN Stadium, New Delhi',
      category: 'CONCERT',
      dateTime: daysFromNow(21),
      ticketPriceMinor: 299900,
      seatsAvailable: 1800,
    },
    {
      eventCode: 'CONF-001',
      name: 'React India 2027',
      venue: 'Grand Hyatt, Goa',
      category: 'CONFERENCE',
      dateTime: daysFromNow(60),
      ticketPriceMinor: 1200000,
      seatsAvailable: 400,
    },
    {
      eventCode: 'CONF-002',
      name: 'The Test-Driven Development Summit',
      venue: 'Bengaluru International Centre',
      category: 'CONFERENCE',
      dateTime: daysFromNow(14),
      ticketPriceMinor: 650000,
      seatsAvailable: 150,
    },
    {
      eventCode: 'SPORT-001',
      name: 'India vs Australia - 3rd ODI',
      venue: 'Wankhede Stadium, Mumbai',
      category: 'SPORTS',
      dateTime: daysFromNow(30),
      ticketPriceMinor: 350000,
      seatsAvailable: 3200,
    },
    {
      eventCode: 'SPORT-002',
      name: 'Mumbai City FC vs Bengaluru FC',
      venue: 'Mumbai Football Arena',
      category: 'SPORTS',
      dateTime: daysFromNow(9),
      ticketPriceMinor: 90000,
      // Deliberately sold out, so the disabled "Book" state is visible.
      seatsAvailable: 0,
    },
    {
      eventCode: 'THEATRE-001',
      name: 'Mughal-e-Azam: The Musical',
      venue: 'NCPA, Mumbai',
      category: 'THEATRE',
      dateTime: daysFromNow(38),
      ticketPriceMinor: 250000,
      seatsAvailable: 600,
    },
    {
      eventCode: 'THEATRE-002',
      name: 'A Midsummer Night’s Dream',
      venue: 'Prithvi Theatre, Mumbai',
      category: 'THEATRE',
      dateTime: daysFromNow(5),
      ticketPriceMinor: 80000,
      seatsAvailable: 120,
    },
    {
      eventCode: 'ARCHIVE-001',
      name: 'New Year Countdown 2027',
      venue: 'Marine Drive, Mumbai',
      category: 'CONCERT',
      // Already past, so it never appears in the upcoming listing.
      dateTime: daysFromNow(-12),
      ticketPriceMinor: 150000,
      seatsAvailable: 500,
    },
  ];

  for (const event of events) {
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      update: {},
      create: event,
    });
  }

  console.log('Seed complete.');
  console.log(`  Admin: ${admin.email} / ${DEMO_PASSWORD}`);
  console.log(`  User:  ${user.email} / ${DEMO_PASSWORD}`);
  console.log(`  Events: ${events.length}`);
}

main()
  .catch((error: unknown) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(() => void prisma.$disconnect());
