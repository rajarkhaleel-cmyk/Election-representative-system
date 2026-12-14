const MALE = [
  "Muhammad Usman", "Ali Hamza", "Hassan Raza", "Abdul Rehman", "Bilal Ahmed", "Fahad Iqbal",
  "Zeeshan Haider", "Saad Mehmood", "Umair Farooq", "Hamid Nawaz", "Waleed Akhtar", "Talha Javed",
  "Danish Saleem", "Shoaib Anwar", "Kamran Aslam", "Imtiaz Hussain", "Arsalan Qadir", "Junaid Rafiq",
];
const FEMALE = [
  "Ayesha Siddiqa", "Fatima Noor", "Maryam Iqbal", "Hira Batool", "Sana Javed", "Iqra Shahid",
  "Mahnoor Fatima", "Rabia Bashir", "Sidra Naz", "Kiran Akram", "Zainab Rasheed", "Amna Tariq",
  "Laiba Kanwal", "Noor ul Ain", "Areeba Yousaf", "Saba Perveen", "Bushra Gul", "Huma Sultana",
];
const SURNAMES = [
  "Khan", "Malik", "Chaudhry", "Butt", "Qureshi", "Sheikh", "Awan", "Bhatti", "Abbasi", "Memon",
  "Soomro", "Baloch", "Khattak", "Yousafzai", "Rajput", "Gondal", "Mirza", "Shah", "Kazmi", "Siddiqui",
  "Jutt", "Niazi", "Durrani", "Leghari", "Solangi", "Afridi", "Bugti", "Hashmi",
];

function pick<T>(list: readonly T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}

/** A random 11-digit number that never starts with 0. */
export function randomCnic(): string {
  let s = String(1 + Math.floor(Math.random() * 9));
  for (let i = 0; i < 10; i++) s += Math.floor(Math.random() * 10);
  return s;
}

export function randomCitizenName(): string {
  const given = Math.random() < 0.5 ? pick(MALE) : pick(FEMALE);
  return Math.random() < 0.7 ? `${given} ${pick(SURNAMES)}` : given;
}
