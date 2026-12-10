import bcrypt from "bcryptjs";
import { Prisma, PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const EVENT_SLUG = "fullstack-workshop-2027";
const ORG_EMAIL = "demo@codecraft.dev";

function daysAgo(n: number, hour = 10, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(hour, minute, 0, 0);
  return d;
}

async function main() {
  const passwordHash = await bcrypt.hash("Demo@12345", 10);

  const org = await prisma.organization.upsert({
    where: { email: ORG_EMAIL },
    update: {
      name: "CodeCraft Club",
      phone: "+91 98765 43210",
      description: "A student-led community that teaches practical software skills through hands-on workshops and real projects.",
      logoUrl: "https://picsum.photos/seed/codecraft-logo/200/200",
      passwordHash,
      isActive: true,
      role: "ORG",
    },
    create: {
      name: "CodeCraft Club",
      email: ORG_EMAIL,
      phone: "+91 98765 43210",
      description: "A student-led community that teaches practical software skills through hands-on workshops and real projects.",
      logoUrl: "https://picsum.photos/seed/codecraft-logo/200/200",
      passwordHash,
      role: "ORG",
      isActive: true,
    },
  });

  const existing = await prisma.event.findUnique({ where: { slug: EVENT_SLUG }, select: { id: true } });

  const eventId = await prisma.$transaction(async (tx) => {
    let event;
    if (existing) {
      await tx.registration.deleteMany({ where: { eventId: existing.id } });
      await tx.ticketCategory.deleteMany({ where: { eventId: existing.id } });
      await tx.formField.deleteMany({ where: { eventId: existing.id } });
      await tx.pageSection.deleteMany({ where: { eventId: existing.id } });
      event = await tx.event.update({
        where: { id: existing.id },
        data: {
          organizationId: org.id,
          name: "Build Your First Full-Stack App: A Hands-On Workshop",
          slug: EVENT_SLUG,
          description: "A beginner-friendly, hands-on workshop where you build and deploy your first full-stack web app in one morning. Learn how the frontend, backend, and database fit together, then ship a live project you can share.",
          category: "Workshop",
          startAt: new Date("2027-01-18T10:00:00+05:30"),
          endAt: new Date("2027-01-18T12:00:00+05:30"),
          mode: "OFFLINE",
          venue: "Main Auditorium",
          onlineLink: null,
          organizerName: "CodeCraft Club",
          contactEmail: "hello@codecraft.dev",
          contactPhone: "+91 98765 43210",
          bannerUrl: "https://picsum.photos/seed/fullstack-banner/1200/600",
          logoUrl: "https://picsum.photos/seed/codecraft-logo/200/200",
          status: "PUBLISHED",
          registrationOpensAt: new Date(),
          registrationClosesAt: new Date("2027-01-17T23:59:59+05:30"),
          maxRegistrations: 150,
          registrationsClosed: false,
          takenDown: false,
          theme: {
            template: "classic",
            primaryColor: "#1d4ed8",
            fontFamily: "Inter",
            heroHeadline: "Build Your First Full-Stack App",
            heroSubtitle: "A hands-on workshop where you go from zero to a deployed web app in one morning.",
          },
        },
        select: { id: true },
      });
    } else {
      event = await tx.event.create({
        data: {
          organizationId: org.id,
          name: "Build Your First Full-Stack App: A Hands-On Workshop",
          slug: EVENT_SLUG,
          description: "A beginner-friendly, hands-on workshop where you build and deploy your first full-stack web app in one morning. Learn how the frontend, backend, and database fit together, then ship a live project you can share.",
          category: "Workshop",
          startAt: new Date("2027-01-18T10:00:00+05:30"),
          endAt: new Date("2027-01-18T12:00:00+05:30"),
          mode: "OFFLINE",
          venue: "Main Auditorium",
          onlineLink: null,
          organizerName: "CodeCraft Club",
          contactEmail: "hello@codecraft.dev",
          contactPhone: "+91 98765 43210",
          bannerUrl: "https://picsum.photos/seed/fullstack-banner/1200/600",
          logoUrl: "https://picsum.photos/seed/codecraft-logo/200/200",
          status: "PUBLISHED",
          registrationOpensAt: new Date(),
          registrationClosesAt: new Date("2027-01-17T23:59:59+05:30"),
          maxRegistrations: 150,
          registrationsClosed: false,
          takenDown: false,
          theme: {
            template: "classic",
            primaryColor: "#1d4ed8",
            fontFamily: "Inter",
            heroHeadline: "Build Your First Full-Stack App",
            heroSubtitle: "A hands-on workshop where you go from zero to a deployed web app in one morning.",
          },
        },
        select: { id: true },
      });
    }

    await tx.ticketCategory.createMany({
      data: [
        { eventId: event.id, name: "General", description: "Open to everyone. Includes workshop access and materials.", quantity: 100, position: 0 },
        { eventId: event.id, name: "Student Pass", description: "Discounted free pass for currently enrolled students. Bring a student ID.", quantity: 50, position: 1 },
        { eventId: event.id, name: "VIP", description: "Front-row seating, a mentor Q&A slot, and a certificate of completion.", quantity: 10, position: 2 },
      ],
    });

    const categories = await tx.ticketCategory.findMany({
      where: { eventId: event.id },
      orderBy: { position: "asc" },
      select: { id: true, name: true },
    });
    const catId = (name: string) => {
      const found = categories.find((c) => c.name === name);
      if (!found) throw new Error(`Missing category: ${name}`);
      return found.id;
    };

    await tx.formField.createMany({
      data: [
        { eventId: event.id, key: "full_name", label: "Full name", type: "SHORT_TEXT", required: true, placeholder: "Your full name", options: Prisma.JsonNull, validation: Prisma.JsonNull, position: 0 },
        { eventId: event.id, key: "email", label: "Email address", type: "EMAIL", required: true, placeholder: "you@example.com", options: Prisma.JsonNull, validation: Prisma.JsonNull, position: 1 },
        { eventId: event.id, key: "phone", label: "Phone number", type: "PHONE", required: true, placeholder: "+91 90000 00000", options: Prisma.JsonNull, validation: Prisma.JsonNull, position: 2 },
        { eventId: event.id, key: "college", label: "College or university", type: "SHORT_TEXT", required: true, placeholder: "Your college or university name", options: Prisma.JsonNull, validation: Prisma.JsonNull, position: 3 },
        { eventId: event.id, key: "year_of_study", label: "Year of study", type: "DROPDOWN", required: true, placeholder: "Select your year", options: ["1st year", "2nd year", "3rd year", "4th year"], validation: Prisma.JsonNull, position: 4 },
        { eventId: event.id, key: "skill_level", label: "Skill level", type: "RADIO", required: true, placeholder: null, options: ["Beginner", "Intermediate", "Advanced"], validation: Prisma.JsonNull, position: 5 },
        { eventId: event.id, key: "topics_of_interest", label: "Topics of interest", type: "CHECKBOX", required: false, placeholder: null, options: ["Frontend", "Backend", "Databases", "Deployment", "AI tools"], validation: Prisma.JsonNull, position: 6 },
        { eventId: event.id, key: "anything_else", label: "Anything else we should know?", type: "LONG_TEXT", required: false, placeholder: "Dietary needs, accessibility requirements, or questions...", options: Prisma.JsonNull, validation: Prisma.JsonNull, position: 7 },
      ],
    });

    await tx.pageSection.createMany({
      data: [
        {
          eventId: event.id, type: "ABOUT", title: "About the workshop", position: 0, enabled: true,
          content: {
            body: "Build Your First Full-Stack App is a friendly, practical workshop for anyone curious about how real web apps are made. In two hours you will learn how the frontend, backend, and database work together, code along with mentors, and deploy a working app you can share with friends. No prior full-stack experience needed?just bring your curiosity and a laptop.",
            highlights: ["Age 16+", "Door time 9:30 AM", "Free parking"],
          },
        },
        {
          eventId: event.id, type: "SCHEDULE", title: "Schedule", position: 1, enabled: true,
          content: {
            items: [
              { time: "10:00 AM", title: "Welcome & setup", description: "Check in, get Wi-Fi, and make sure your laptop is ready." },
              { time: "10:10 AM", title: "How a web app works", description: "A simple tour of frontend, backend, and databases using a real example." },
              { time: "10:30 AM", title: "Live coding: build the app", description: "Code along as we build a small full-stack app step by step." },
              { time: "11:20 AM", title: "Deploy and share", description: "Put your app online and learn how to share the link." },
              { time: "11:40 AM", title: "Q&A and networking", description: "Ask questions, meet the mentors, and connect with other builders." },
              { time: "12:00 PM", title: "Wrap-up & certificates", description: "Key takeaways, next steps, and certificates for participants." },
            ],
          },
        },
        {
          eventId: event.id, type: "SPEAKERS", title: "Speakers & mentors", position: 2, enabled: true,
          content: {
            items: [
              { name: "Priya Raman", role: "Frontend Engineer, NovaLabs", bio: "Priya builds accessible web interfaces and loves helping beginners ship their first projects.", photoUrl: "https://picsum.photos/seed/speaker-priya/400/400" },
              { name: "Arjun Mehta", role: "Full-Stack Developer, Stackwise", bio: "Arjun works across React and Node.js and enjoys turning complex ideas into simple, working apps.", photoUrl: "https://picsum.photos/seed/speaker-arjun/400/400" },
              { name: "Dr. S. Kumar", role: "Professor of Computer Science", bio: "Dr. Kumar mentors student developers and researches practical ways to teach software engineering.", photoUrl: "https://picsum.photos/seed/speaker-kumar/400/400" },
            ],
          },
        },
        {
          eventId: event.id, type: "SPONSORS", title: "Sponsors & partners", position: 3, enabled: true,
          content: {
            items: [
              { name: "NovaLabs", logoUrl: "https://picsum.photos/seed/sponsor-novalabs/300/120", url: "https://example.com/novalabs" },
              { name: "Stackwise", logoUrl: "https://picsum.photos/seed/sponsor-stackwise/300/120", url: "https://example.com/stackwise" },
            ],
          },
        },
        {
          eventId: event.id, type: "VENUE", title: "Venue", position: 4, enabled: true,
          content: {
            name: "Main Auditorium",
            address: "Main Auditorium, City Engineering College, 12 College Road, Bengaluru, Karnataka 560001",
            mapUrl: "https://maps.google.com/?q=Main+Auditorium+Bengaluru",
            note: "Enter from Gate 2. Free parking is available near the auditorium. Doors open at 9:30 AM for setup.",
          },
        },
        {
          eventId: event.id, type: "FAQ", title: "Frequently asked questions", position: 5, enabled: true,
          content: {
            items: [
              { question: "Is it free?", answer: "Yes. The workshop is completely free, but seats are limited so please register in advance." },
              { question: "Do I need coding experience?", answer: "No. The session is beginner-friendly. Basic familiarity with computers is enough?we'll guide you through the rest." },
              { question: "What should I bring?", answer: "Bring a laptop with a charger and a modern web browser installed. We'll share setup instructions before the event." },
              { question: "Will I get a certificate?", answer: "Yes. All participants who attend the full workshop will receive a certificate of completion." },
              { question: "Will the slides be shared?", answer: "Yes. We'll email the slides and the project code to all registered participants after the workshop." },
            ],
          },
        },
        {
          eventId: event.id, type: "CONTACT", title: "Contact", position: 6, enabled: true,
          content: {
            email: "hello@codecraft.dev",
            phone: "+91 98765 43210",
            note: "Have a question about the workshop? Reach out and the CodeCraft Club team will get back to you.",
          },
        },
      ],
    });

    const registrations: Prisma.RegistrationCreateManyInput[] = [
      { fullName: "Aarav Sharma", email: "aarav.sharma@example.com", phone: "+91 98111 10001", ticket: "General", days: 10, hour: 9, college: "City Engineering College", year: "2nd year", skill: "Beginner", topics: ["Frontend", "Deployment"], note: "Excited to build my first app!" },
      { fullName: "Diya Patel", email: "diya.patel@example.com", phone: "+91 98111 10002", ticket: "Student Pass", days: 10, hour: 14, college: "National Institute of Technology", year: "1st year", skill: "Beginner", topics: ["Frontend"], note: "" },
      { fullName: "Rahul Verma", email: "rahul.verma@example.com", phone: "+91 98111 10003", ticket: "General", days: 9, hour: 11, college: "City Engineering College", year: "3rd year", skill: "Intermediate", topics: ["Backend", "Databases"], note: "Looking forward to the deployment part." },
      { fullName: "Sneha Iyer", email: "sneha.iyer@example.com", phone: "+91 98111 10004", ticket: "Student Pass", days: 9, hour: 16, college: "Sunrise College of Arts and Science", year: "2nd year", skill: "Beginner", topics: ["Frontend", "AI tools"], note: "" },
      { fullName: "Karthik Nair", email: "karthik.nair@example.com", phone: "+91 98111 10005", ticket: "VIP", days: 8, hour: 10, college: "Tech Valley University", year: "4th year", skill: "Advanced", topics: ["Backend", "Deployment", "Databases"], note: "Would love to ask about production best practices." },
      { fullName: "Meera Reddy", email: "meera.reddy@example.com", phone: "+91 98111 10006", ticket: "General", days: 8, hour: 13, college: "City Engineering College", year: "1st year", skill: "Beginner", topics: ["Frontend"], note: "" },
      { fullName: "Aditya Singh", email: "aditya.singh@example.com", phone: "+91 98111 10007", ticket: "Student Pass", days: 7, hour: 9, college: "Greenfield Institute of Technology", year: "3rd year", skill: "Intermediate", topics: ["Frontend", "Backend"], note: "I have used HTML/CSS before but not a backend." },
      { fullName: "Priya Das", email: "priya.das@example.com", phone: "+91 98111 10008", ticket: "General", days: 7, hour: 15, college: "City Engineering College", year: "2nd year", skill: "Beginner", topics: ["Databases", "Deployment"], note: "" },
      { fullName: "Rohan Gupta", email: "rohan.gupta@example.com", phone: "+91 98111 10009", ticket: "VIP", days: 6, hour: 11, college: "Metropolitan Business School", year: "4th year", skill: "Intermediate", topics: ["AI tools", "Deployment"], note: "Interested in how AI tools fit into full-stack workflows." },
      { fullName: "Ananya Kulkarni", email: "ananya.kulkarni@example.com", phone: "+91 98111 10010", ticket: "Student Pass", days: 6, hour: 17, college: "National Institute of Technology", year: "1st year", skill: "Beginner", topics: ["Frontend", "Backend", "Databases"], note: "" },
      { fullName: "Vikram Joshi", email: "vikram.joshi@example.com", phone: "+91 98111 10011", ticket: "General", days: 5, hour: 10, college: "City Engineering College", year: "3rd year", skill: "Intermediate", topics: ["Backend"], note: "Can we cover authentication basics?" },
      { fullName: "Isha Khan", email: "isha.khan@example.com", phone: "+91 98111 10012", ticket: "General", days: 5, hour: 12, college: "Sunrise College of Arts and Science", year: "2nd year", skill: "Beginner", topics: ["Frontend", "Deployment"], note: "" },
      { fullName: "Siddharth Rao", email: "siddharth.rao@example.com", phone: "+91 98111 10013", ticket: "Student Pass", days: 4, hour: 9, college: "Tech Valley University", year: "4th year", skill: "Advanced", topics: ["Backend", "Databases", "Deployment"], note: "Happy to help beginners at my table." },
      { fullName: "Nisha Menon", email: "nisha.menon@example.com", phone: "+91 98111 10014", ticket: "General", days: 4, hour: 14, college: "Greenfield Institute of Technology", year: "1st year", skill: "Beginner", topics: ["Frontend"], note: "This will be my first workshop." },
      { fullName: "Arjun Bhat", email: "arjun.bhat@example.com", phone: "+91 98111 10015", ticket: "Student Pass", days: 4, hour: 18, college: "City Engineering College", year: "2nd year", skill: "Beginner", topics: ["AI tools", "Frontend"], note: "" },
      { fullName: "Kavya Pillai", email: "kavya.pillai@example.com", phone: "+91 98111 10016", ticket: "VIP", days: 3, hour: 10, college: "Metropolitan Business School", year: "3rd year", skill: "Intermediate", topics: ["Frontend", "Backend", "Deployment"], note: "Please reserve a front seat, I have a hearing aid." },
      { fullName: "Manish Tiwari", email: "manish.tiwari@example.com", phone: "+91 98111 10017", ticket: "General", days: 3, hour: 13, college: "National Institute of Technology", year: "4th year", skill: "Intermediate", topics: ["Databases", "Backend"], note: "" },
      { fullName: "Pooja Agarwal", email: "pooja.agarwal@example.com", phone: "+91 98111 10018", ticket: "Student Pass", days: 2, hour: 11, college: "Sunrise College of Arts and Science", year: "1st year", skill: "Beginner", topics: ["Frontend"], note: "Do I need to install anything before coming?" },
      { fullName: "Harsh Choudhary", email: "harsh.choudhary@example.com", phone: "+91 98111 10019", ticket: "General", days: 2, hour: 16, college: "City Engineering College", year: "2nd year", skill: "Beginner", topics: ["Frontend", "Backend"], note: "" },
      { fullName: "Ritu Saxena", email: "ritu.saxena@example.com", phone: "+91 98111 10020", ticket: "General", days: 2, hour: 19, college: "Greenfield Institute of Technology", year: "3rd year", skill: "Intermediate", topics: ["Deployment", "AI tools"], note: "Curious about deploying with free tools." },
      { fullName: "Neha Mishra", email: "neha.mishra@example.com", phone: "+91 98111 10021", ticket: "Student Pass", days: 1, hour: 9, college: "Tech Valley University", year: "2nd year", skill: "Beginner", topics: ["Frontend", "Databases"], note: "" },
      { fullName: "Sanjay Pandey", email: "sanjay.pandey@example.com", phone: "+91 98111 10022", ticket: "General", days: 1, hour: 12, college: "City Engineering College", year: "1st year", skill: "Beginner", topics: ["Backend"], note: "" },
      { fullName: "Tanvi Shah", email: "tanvi.shah@example.com", phone: "+91 98111 10023", ticket: "Student Pass", days: 1, hour: 15, college: "National Institute of Technology", year: "3rd year", skill: "Intermediate", topics: ["Frontend", "AI tools"], note: "I've tried some AI coding tools already." },
      { fullName: "Mohit Jain", email: "mohit.jain@example.com", phone: "+91 98111 10024", ticket: "General", days: 0, hour: 9, college: "Metropolitan Business School", year: "4th year", skill: "Advanced", topics: ["Backend", "Databases", "Deployment"], note: "Looking forward to it." },
      { fullName: "Aisha Fernandes", email: "aisha.fernandes@example.com", phone: "+91 98111 10025", ticket: "Student Pass", days: 0, hour: 11, college: "Sunrise College of Arts and Science", year: "1st year", skill: "Beginner", topics: ["Frontend", "Deployment"], note: "No experience yet, but very keen to learn!" },
    ].map((r, i) => ({
      eventId: event.id,
      ticketCategoryId: catId(r.ticket),
      registrationCode: `CCW27-${String(i + 1).padStart(4, "0")}`,
      fullName: r.fullName,
      email: r.email,
      phone: r.phone,
      status: "CONFIRMED" as const,
      createdAt: daysAgo(r.days, r.hour, (i * 7) % 60),
      answers: {
        full_name: r.fullName,
        email: r.email,
        phone: r.phone,
        college: r.college,
        year_of_study: r.year,
        skill_level: r.skill,
        topics_of_interest: r.topics,
        anything_else: r.note,
      } as Prisma.InputJsonValue,
    }));

    await tx.registration.createMany({ data: registrations });

    return event.id;
  });

  const counts = await prisma.event.findUnique({
    where: { id: eventId },
    select: {
      name: true,
      slug: true,
      status: true,
      _count: { select: { ticketCategories: true, formFields: true, pageSections: true, registrations: true } },
    },
  });

  console.log("Seed complete:");
  console.log(`  Organization: ${org.name} (${org.email})`);
  console.log(`  Event: ${counts?.name} [${counts?.slug}] ${counts?.status}`);
  console.log(`  Tickets: ${counts?._count.ticketCategories}, Fields: ${counts?._count.formFields}, Sections: ${counts?._count.pageSections}, Registrations: ${counts?._count.registrations}`);
  console.log("  Login: demo@codecraft.dev / Demo@12345");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
