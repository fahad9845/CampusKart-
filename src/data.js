export const categories = [
  'Books and Notes',
  'Electronics',
  'Calculators',
  'Stationery',
  'Lab Equipment',
  'Sports Equipment',
  'Hostel Essentials',
  'Others'
];

export const categoryIcons = ['▤', '⌨', '▦', '✎', '⚗', '◉', '⌂', '⊞'];
export const conditions = ['Like new', 'Good', 'Fair'];

const demoStudents = [
  { id: 'demo-student-1', name: 'Aarav Sharma', email: 'demo1@campuskart.example', college: 'RV College of Engineering' },
  { id: 'demo-student-2', name: 'Ananya Rao', email: 'demo2@campuskart.example', college: 'RV College of Engineering' },
  { id: 'demo-student-3', name: 'Rohan Patel', email: 'demo3@campuskart.example', college: 'PES University' }
];

const sampleListings = [
  ['Engineering Mathematics textbook', 350, 'Books and Notes', 'book', 'Good'],
  ['Scientific calculator', 650, 'Calculators', 'calculator', 'Like new'],
  ['Java programming book', 280, 'Books and Notes', 'book', 'Good'],
  ['Computer Networks notes', 150, 'Books and Notes', 'stationery', 'Good'],
  ['Laptop — 8 GB RAM, 256 GB SSD', 18500, 'Electronics', 'laptop', 'Good'],
  ['Wireless keyboard', 750, 'Electronics', 'keyboard', 'Like new'],
  ['White lab coat — size M', 220, 'Lab Equipment', 'coat', 'Good'],
  ['Engineering drawing kit', 450, 'Stationery', 'stationery', 'Like new'],
  ['Compact study table', 1200, 'Hostel Essentials', 'table', 'Good'],
  ['Everyday campus backpack', 500, 'Others', 'backpack', 'Good'],
  ['Basketball', 400, 'Sports Equipment', 'sport', 'Good'],
  ['Over-ear headphones', 950, 'Electronics', 'headphones', 'Like new'],
  ['Adjustable study lamp', 380, 'Hostel Essentials', 'lamp', 'Good'],
  ['Semester notebook bundle', 120, 'Stationery', 'stationery', 'Like new'],
  ['Physics practical record and notes', 180, 'Books and Notes', 'book', 'Fair'],
  ['Spare scientific calculator', 480, 'Calculators', 'calculator', 'Good']
];

export function createDemoData() {
  const now = Date.now();
  return {
    version: 1,
    users: [
      ...demoStudents.map(student => ({ ...student, password: 'CampusKartDemo1!', role: 'student', active: true })),
      {
        id: 'demo-admin',
        name: 'Campus Administrator',
        email: 'admin@campuskart.demo',
        password: 'CampusKartAdmin!',
        college: 'Campus Administration',
        role: 'admin',
        active: true
      }
    ],
    products: sampleListings.map(([name, price, category, image, condition], index) => {
      const seller = demoStudents[index % demoStudents.length];
      return {
        id: `demo-listing-${index + 1}`,
        name,
        description: `${name}, used during my college semester. ${condition === 'Like new' ? 'Very lightly used and well cared for.' : 'In working condition with normal signs of use.'} Available for inspection and pickup on campus. This is a demonstration listing with an illustrative image.`,
        price,
        category,
        condition,
        image: `/images/${image}.svg`,
        sellerId: seller.id,
        college: seller.college,
        contact: '0000000000',
        status: 'available',
        featured: index < 4,
        createdAt: new Date(now - index * 86400000).toISOString()
      };
    }),
    requests: []
  };
}
