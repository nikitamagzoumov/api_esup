import { PrismaClient } from '../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import bcrypt from 'bcrypt';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const adapter = new PrismaPg(pool);

const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('🌱 Début du seeding...');

  const password = await bcrypt.hash('password', 10);

  // Nettoyage de la base de données
  await prisma.notification.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.report.deleteMany();
  await prisma.internship.deleteMany();
  await prisma.application.deleteMany();
  await prisma.offer.deleteMany();
  await prisma.student.deleteMany();
  await prisma.user.deleteMany();

  // Création des utilisateurs
  const internshipManager = await prisma.user.create({
    data: {
      casId: 'cas-manager-001',
      firstName: 'Ali',
      lastName: 'Ayadi',
      email: 'ali.ayadi@unistra.fr',
      password: password,
      role: 'INTERNSHIP_MANAGER',
    },
  });

  const tutorTeacher = await prisma.user.create({
    data: {
      casId: 'cas-tutor-001',
      firstName: 'Romain',
      lastName: 'Orhand',
      email: 'rorhand@unistra.fr',
      password: password,
      role: 'TUTOR_TEACHER',
    },
  });

  const teacherBlindauer = await prisma.user.create({
    data: {
      casId: 'cas-tutor-002',
      firstName: 'Emmanuel',
      lastName: 'Blindauer',
      email: 'e.blindauer@unistra.fr',
      password,
      role: 'TUTOR_TEACHER',
    },
  });

  const teacherGossa = await prisma.user.create({
    data: {
      casId: 'cas-tutor-003',
      firstName: 'Julien',
      lastName: 'Gossa',
      email: 'julien.gossa@unistra.fr',
      password,
      role: 'TUTOR_TEACHER',
    },
  });

  const teacherZimmermann = await prisma.user.create({
    data: {
      casId: 'cas-tutor-004',
      firstName: 'Mathieu',
      lastName: 'Zimmermann',
      email: 'ma.zimmermann@unistra.fr',
      password,
      role: 'TUTOR_TEACHER',
    },
  });

  const adminUserBaptiste = await prisma.user.create({
    data: {
      casId: 'cas-student-001',
      firstName: 'Baptiste',
      lastName: 'Kieffer',
      email: 'baptiste.kieffer2@etu.unistra.fr',
      password: password,
      role: 'INTERNSHIP_MANAGER',
    },
  });

  const studentUser1 = await prisma.user.create({
    data: {
      casId: 'cas-student-005',
      firstName: 'Amine',
      lastName: 'Benomar',
      email: 'amine.benomar@etu.unistra.fr',
      password: password,
      role: 'STUDENT',
    },
  });

  const tutorDylan = await prisma.user.create({
    data: {
      casId: 'cas-student-002',
      firstName: 'Dylan',
      lastName: 'Rakotomahefa',
      email: 'dylan-lewis.dylan@etu.unistra.fr',
      password: password,
      role: 'TUTOR_TEACHER',
    },
  });

  const studentUser2 = await prisma.user.create({
    data: {
      casId: 'cas-student-014',
      firstName: 'Lucien',
      lastName: 'Schwob',
      email: 'lucien.schwob@etu.unistra.fr',
      password: password,
      role: 'STUDENT',
    },
  });

  const studentUser3 = await prisma.user.create({
    data: {
      casId: 'cas-student-003',
      firstName: 'Nikita',
      lastName: 'Magzoumov',
      email: 'nikita.magzoumov@etu.unistra.fr',
      password: password,
      role: 'STUDENT',
    },
  });

  const studentUser4 = await prisma.user.create({
    data: {
      casId: 'cas-student-004',
      firstName: 'Maxime',
      lastName: 'Lamorlette',
      email: 'maxime.lamorlette@etu.unistra.fr',
      password: password,
      role: 'STUDENT',
    },
  });

  // Nouveau jeu de données d'étudiants demandés
  const requestedStudentsData = [
    { firstName: 'Yann', lastName: 'Glady', email: 'yann.glady@etu.unistra.fr' },
    { firstName: 'Aymeric', lastName: 'LE ROUX', email: 'aymeric.le-roux@etu.unistra.fr' },
    { firstName: 'Nathan', lastName: 'REUTENAUER--LONGEAU', email: 'nathan.reutenauer-longeau@etu.unistra.fr' },
    { firstName: 'Matthias', lastName: 'Sami', email: 'matthias.sami@etu.unistra.fr' },
    { firstName: 'Yuri', lastName: 'Smoliak', email: 'yuri.smoliak@etu.unistra.fr' },
    { firstName: 'Ayoub', lastName: 'Tajani', email: 'ayoub.tajani@etu.unistra.fr' },
    { firstName: 'Daonguyen', lastName: 'Tran', email: 'daonguyen.tran@etu.unistra.fr' },
    { firstName: 'Daniel', lastName: 'Yang', email: 'daniel.yang@etu.unistra.fr' },
  ];

  // Création des étudiants
  const student1 = await prisma.student.create({
    data: {
      groupTp: 'TP1',
      userId: studentUser1.id,
    },
  });

  const student2 = await prisma.student.create({
    data: {
      groupTp: 'TP1',
      userId: studentUser2.id,
    },
  });

  const student3 = await prisma.student.create({
    data: {
      groupTp: 'TP2',
      userId: studentUser3.id,
    },
  });

  const student4 = await prisma.student.create({
    data: {
      groupTp: 'TP4',
      userId: studentUser4.id,
    },
  });

  // Création en boucle des nouveaux étudiants
  const newStudents: { user: any; student: any }[] = [];
  const groupTps = ['TP1', 'TP2', 'TP3', 'TP4'];

  for (let i = 0; i < requestedStudentsData.length; i++) {
    const sData = requestedStudentsData[i];
    const casNumber = String(6 + i).padStart(3, '0'); // cas-student-006, cas-student-007...
    
    const user = await prisma.user.create({
      data: {
        casId: `cas-student-${casNumber}`,
        firstName: sData.firstName,
        lastName: sData.lastName,
        email: sData.email,
        password: password,
        role: 'STUDENT',
      },
    });

    const student = await prisma.student.create({
      data: {
        groupTp: groupTps[i % groupTps.length],
        userId: user.id,
      },
    });

    newStudents.push({ user, student });
  }

  // Création des offres de stage
  const offer1 = await prisma.offer.create({
    data: {
      url: 'https://icube.unistra.fr/offres-demploi/theses-et-stages/',
      title: 'Stage développement Full-Stack',
      description: "Développement d'un site pour la plateforme BiGEst-ICube",
      company: 'ICube',
      status: 'AVAILABLE',
      address: '1 rue Eugène Boeckel, 67000 Strasbourg',
      country: 'France',
      filledByUserId: internshipManager.id,
    },
  });

  const offer2 = await prisma.offer.create({
    data: {
      url: 'https://www.hellowork.com/fr-fr/',
      title: 'Stage DevOps',
      description: 'Automatisation CI/CD et déploiement cloud',
      company: 'CloudSolutions',
      status: 'AVAILABLE',
      address: '277 Avenue de Colmar, Strasbourg',
      country: 'France',
      filledByUserId: internshipManager.id,
    },
  });

  const offer3 = await prisma.offer.create({
    data: {
      url: 'https://www.hellowork.com/fr-fr/',
      title: 'Stage développement Java',
      description: 'Développement d\'une application de gestion de données',
      company: 'DataCorp',
      status: 'AVAILABLE',
      address: 'Campus d\'Illkirch, 67400 Illkirch-Graffenstaden',
      country: 'France',
      filledByUserId: studentUser3.id,
    },
  });

  const offer4 = await prisma.offer.create({
    data: {
      title: 'Stage Data Science',
      description: 'Analyse de données et machine learning',
      company: 'DataTech',
      status: 'WAITING',
      address: '789 Boulevard des Données',
      country: 'France',
      filledByUserId: studentUser2.id,
    },
  });

  // Offres de stage additionnelles pour les nouveaux étudiants
  const mockCompanies = ['Google', 'Amazon', 'Sopra Steria', 'Capgemini', 'Unistra IT', 'Euro-Information', 'Hager Group', 'Electricité de Strasbourg', 'Strasbourg Eurométropole'];
  const mockTitles = [
    'Stage Développeur Front-end Next.js',
    'Stage Data Engineer Cloud',
    'Stage Développeur Angular & NestJS',
    'Stage Administration Systèmes et Réseaux',
    'Stage Développeur Mobile Flutter',
    'Stage Intégration de Solutions ERP',
    'Stage R&D Traitement Automatique du Langage',
    'Stage Cybersécurité et Pentesting',
    'Stage Administrateur Base de Données PostgreSQL'
  ];
  const mockDescriptions = [
    'Conception et implémentation de maquettes réactives sous Next.js.',
    'Automatisation de flux d\'ingestion de données massives sur AWS.',
    'Développement de modules métier dans une application de gestion scolaire.',
    'Audit, maintenance et déploiement d\'équipements de routage sécurisés.',
    'Création d\'une application mobile cross-platform pour le suivi de production.',
    'Paramétrage et migration de bases de données vers un ERP moderne.',
    'Application de grands modèles de langage pour la classification de documents administratifs.',
    'Analyse de vulnérabilités et rédaction de préconisations de sécurité pour les serveurs internes.',
    'Optimisation de requêtes complexes et mise en place de réplications de bases de données.'
  ];
  const mockAddresses = [
    '4 rue Blaise Pascal, Strasbourg',
    '15 Avenue de l\'Europe, Schiltigheim',
    '1 Place de l\'Étoile, Strasbourg',
    '23 Rue du Vingt-Deux Novembre, Strasbourg',
    '8 Rue de l\'Université, Strasbourg',
    '34 Rue du Wacken, Strasbourg',
    '12 Route de Strasbourg, Obernai',
    '26 Boulevard du Président Wilson, Strasbourg',
    '1 Parc de l\'Etoile, Strasbourg'
  ];

  const additionalOffers: any[] = [];
  for (let i = 0; i < mockTitles.length; i++) {
    const offer = await prisma.offer.create({
      data: {
        url: 'https://www.unistra.fr',
        title: mockTitles[i],
        description: mockDescriptions[i],
        company: mockCompanies[i % mockCompanies.length],
        status: 'AVAILABLE',
        address: mockAddresses[i],
        country: 'France',
        filledByUserId: internshipManager.id,
      },
    });
    additionalOffers.push(offer);
  }

  // Création des candidatures
  await prisma.application.create({
    data: {
      date: new Date('2026-01-10'),
      offerId: offer1.id,
      studentId: student1.id,
    },
  });

  await prisma.application.create({
    data: {
      date: new Date('2026-01-12'),
      offerId: offer2.id,
      studentId: student2.id,
    },
  });

  await prisma.application.create({
    data: {
      date: new Date('2026-01-15'),
      offerId: offer1.id,
      studentId: student3.id,
    },
  });

  await prisma.application.create({
    data: {
      date: new Date('2026-05-15'),
      offerId: offer2.id,
      studentId: student4.id,
    },
  });

  // Candidatures aléatoires pour les nouveaux étudiants
  const allOffers = [offer1, offer2, offer3, ...additionalOffers];
  for (const { student } of newStudents) {
    const numApps = Math.floor(Math.random() * 2) + 1; // 1 à 2 candidatures par étudiant
    const shuffledOffers = [...allOffers].sort(() => 0.5 - Math.random());
    for (let j = 0; j < numApps; j++) {
      await prisma.application.create({
        data: {
          date: new Date(`2026-02-${10 + j * 5}`),
          offerId: shuffledOffers[j].id,
          studentId: student.id,
        },
      });
    }
  }

  // Création du stage existant
  await prisma.internship.create({
    data: {
      startDate: new Date('2026-03-01'),
      endDate: new Date('2026-08-31'),
      studentId: student1.id,
      offerId: offer1.id,
      supervisorId: tutorTeacher.id,
    },
  });

  // Création de stages aléatoires pour les nouveaux étudiants
  const tutors = [tutorTeacher, teacherBlindauer, teacherGossa, teacherZimmermann, tutorDylan];
  const availableOffers = [...additionalOffers];
  
  // Associer un stage à 6 des 9 nouveaux étudiants de façon aléatoire
  const shuffledNewStudents = [...newStudents].sort(() => 0.5 - Math.random());
  const numInternships = 6;

  for (let i = 0; i < numInternships; i++) {
    const { student, user } = shuffledNewStudents[i];
    const offer = availableOffers[i];
    const supervisor = tutors[i % tutors.length];

    await prisma.internship.create({
      data: {
        startDate: new Date('2026-04-01'),
        endDate: new Date('2026-09-30'),
        studentId: student.id,
        offerId: offer.id,
        supervisorId: supervisor.id,
      },
    });

    // Marquer l'offre comme pourvue
    await prisma.offer.update({
      where: { id: offer.id },
      data: { status: 'PROVIDED' },
    });

    // Créer des rapports d'activité pour ces stages en fonction de l'avancement
    if (i < 2) {
      // 1 validé, 1 non-rempli (futur)
      const repValidated = await prisma.report.create({
        data: {
          status: 'VALIDATED',
          fileUrl: `/uploads/reports/rapport_stage_${user.lastName.toLowerCase()}_1.pdf`,
          deliveryDate: new Date('2026-05-10'),
          deadline: new Date('2026-05-15'),
          studentId: student.id,
          validatorId: supervisor.id,
        },
      });

      await prisma.report.create({
        data: {
          status: 'UNFILLED',
          studentId: student.id,
          deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // dans 14 jours
        },
      });

      // Ajout de commentaires sur le rapport validé
      await prisma.comment.create({
        data: {
          text: 'Excellent début de stage. Le plan de travail est cohérent et les premiers livrables sont prometteurs.',
          reportId: repValidated.id,
          userId: supervisor.id,
        },
      });

      await prisma.comment.create({
        data: {
          text: 'Merci pour vos retours, je poursuis sur la phase d\'architecture de la base de données.',
          reportId: repValidated.id,
          userId: user.id,
        },
      });

    } else if (i < 4) {
      // 1 en attente, 1 non-rempli (futur)
      await prisma.report.create({
        data: {
          status: 'WAITING',
          fileUrl: `/uploads/reports/rapport_stage_${user.lastName.toLowerCase()}_waiting.pdf`,
          deliveryDate: new Date('2026-06-20'),
          deadline: new Date('2026-06-25'),
          studentId: student.id,
        },
      });

      await prisma.report.create({
        data: {
          status: 'UNFILLED',
          studentId: student.id,
          deadline: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // dans 5 jours
        },
      });
    } else {
      // Juste 1 non-rempli
      await prisma.report.create({
        data: {
          status: 'UNFILLED',
          studentId: student.id,
          deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // dans 7 jours
        },
      });
    }
  }

  // Création des rapports existants
  await prisma.report.create({
    data: {
      status: 'UNFILLED',
      studentId: student1.id,
      deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    },
  });

  await prisma.report.create({
    data: {
      status: 'UNFILLED',
      studentId: student2.id,
      deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    },
  });

  console.log('✅ Seeding terminé avec succès !');
  console.log(`📊 Créé : ${await prisma.user.count()} utilisateurs`);
  console.log(`📊 Créé : ${await prisma.student.count()} étudiants`);
  console.log(`📊 Créé : ${await prisma.offer.count()} offres`);
  console.log(`📊 Créé : ${await prisma.application.count()} candidatures`);
  console.log(`📊 Créé : ${await prisma.internship.count()} stages`);
  console.log(`📊 Créé : ${await prisma.report.count()} rapports`);
  console.log(`📊 Créé : ${await prisma.comment.count()} commentaires`);
}

main()
  .catch((e) => {
    console.error('❌ Erreur lors du seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });