// Sample data so the app has something to show on first launch.
// Replace with real data from a backend before going live.
const DAY = 24 * 60 * 60 * 1000;

export function makeSeed() {
  const now = Date.now();
  const jobs = [
    {
      id: 'job-rn',
      title: 'React Native Developer',
      category: 'Engineering',
      type: 'Full Time',
      location: 'Remote',
      experience: '2-4 yrs',
      description:
        'Build and ship our cross-platform mobile apps for Android and iOS. You will work closely with design and backend teams to deliver smooth, reliable features.',
      requirements: [
        '2+ years building apps with React Native',
        'Published at least one app on Play Store or App Store',
        'Comfortable with REST APIs and Git',
      ],
      skills: ['React Native', 'JavaScript', 'TypeScript', 'REST APIs'],
      open: true,
      postedAt: now - 2 * DAY,
    },
    {
      id: 'job-sse',
      title: 'Senior Software Engineer',
      category: 'Engineering',
      type: 'Full Time',
      location: 'Remote India',
      experience: '6+ yrs',
      description:
        'Lead the design and development of scalable backend services and mentor other engineers on the team.',
      requirements: [
        '6+ years of professional software development',
        'Strong experience with Node.js or Java',
        'Experience designing APIs and databases',
      ],
      skills: ['Node.js', 'Java', 'SQL', 'AWS'],
      open: true,
      postedAt: now - 4 * DAY,
    },
    {
      id: 'job-data',
      title: 'Data Engineer',
      category: 'Engineering',
      type: 'Full Time',
      location: 'Remote',
      experience: '2-4 yrs',
      description:
        'Design and maintain data pipelines that power analytics and reporting for our clients.',
      requirements: [
        'Experience with Python and SQL',
        'Hands-on with ETL tools and cloud data warehouses',
      ],
      skills: ['Python', 'SQL', 'ETL', 'Spark'],
      open: true,
      postedAt: now - 6 * DAY,
    },
    {
      id: 'job-it',
      title: 'IT Support Specialist',
      category: 'Administrator',
      type: 'Full Time',
      location: 'Chennai',
      experience: '2-5 yrs',
      description:
        'Support our team with hardware, software and network issues, and keep our systems running smoothly.',
      requirements: [
        '2+ years in IT support',
        'Good knowledge of Windows, networking and Office 365',
      ],
      skills: ['Windows', 'Networking', 'Office 365'],
      open: true,
      postedAt: now - 8 * DAY,
    },
  ];

  // Two sample applicants so the admin screens are not empty.
  const applications = [
    {
      id: 'app-s1',
      jobId: 'job-rn',
      mine: false,
      name: 'Rahul Mehta',
      email: 'rahul.mehta@example.com',
      phone: '+91 98765 43210',
      linkedin: 'linkedin.com/in/rahul-mehta',
      about:
        "Hello! I'm Rahul, a React Native developer with 3 years of experience. I have built two apps for e-commerce clients and enjoy writing clean, well-tested code.",
      skills: ['React Native', 'Redux', 'Firebase'],
      resume: { name: 'Rahul_Mehta_CV.pdf', size: 210000 },
      status: 'Applied',
      appliedAt: now - 1 * DAY,
    },
    {
      id: 'app-s2',
      jobId: 'job-rn',
      mine: false,
      name: 'Sneha Iyer',
      email: 'sneha.iyer@example.com',
      phone: '+91 91234 56780',
      linkedin: '',
      about:
        "Hi, I'm Sneha. I build mobile apps with React Native and TypeScript and I care a lot about accessibility and good user experience.",
      skills: ['React Native', 'TypeScript', 'UI design'],
      resume: { name: 'Sneha_Iyer_Resume.pdf', size: 180000 },
      status: 'Shortlisted',
      appliedAt: now - 2 * DAY,
    },
  ];

  return { jobs, applications };
}
