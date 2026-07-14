import { test, expect } from '@playwright/test';
import { randomInt } from 'crypto';

const BASE_URL = 'http://localhost:5173';
const API_URL = 'http://localhost:5000';

const uniqueId = () => {
  const ts = Date.now().toString();
  const pid = process.pid.toString();
  const rnd = randomInt(100000, 1000000).toString();
  return `${ts}-${pid}-${rnd}`;
};

const randomIP = () => `10.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}`;

const makePhone = () => {
  const suffix = randomInt(100000000, 1000000000).toString();
  return `03${suffix}`;
};

const makeCNIC = () => {
  const suffix = randomInt(10000000, 100000000).toString();
  return `42101${suffix}`;
};

const makeEmail = (prefix: string) => `${prefix}-${uniqueId()}@doclink.co`;

const makePMDC = () => {
  const suffix = randomInt(10000, 100000).toString();
  return `PM-${process.pid}-${suffix}`;
};

const approveDoctor = async (request: any, doctorId: string) => {
  const adminLogin = await request.post(`${API_URL}/api/master-panel/login`, {
    data: {
      email: 'admin@system.com',
      password: 'Admin@123',
    },
    headers: {
      'X-Forwarded-For': randomIP(),
    },
  });

  expect(adminLogin.status()).toBe(200);
  const { token } = await adminLogin.json();

  const approve = await request.put(
    `${API_URL}/api/master-panel/doctors/verify/${doctorId}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        'X-Forwarded-For': randomIP(),
      },
    }
  );

  expect(approve.status()).toBe(200);
  return approve;
};

test.describe('DocLink Authentication Flow', () => {
  test('Patient can sign up and sign in', async ({ page, request }) => {
    const email = makeEmail('patient');
    const phone = makePhone();
    const password = 'TestPass123';

    const signup = await request.post(`${API_URL}/api/patient/signup`, {
      data: {
        name: 'Test Patient',
        email,
        phone,
        password,
      },
      headers: {
        'X-Forwarded-For': randomIP(),
      },
    });

    expect(signup.status()).toBe(201);
    const signupBody = await signup.json();
    expect(signupBody.success).toBe(true);

    await page.goto(`${BASE_URL}/patient/login`);
    await page.getByPlaceholder('name@example.com').fill(email);
    await page.getByPlaceholder('••••••••').fill(password);
    await page.getByRole('button', { name: /^Sign In$/i }).click();

    await expect(page).toHaveURL(`${BASE_URL}/patient`);
  });

  test('Doctor can sign up, be approved, and sign in', async ({ page, request }) => {
    const email = makeEmail('doctor');
    const phone = makePhone();
    const cnic = makeCNIC();
    const password = 'TestPass123';
    const pmdcNumber = makePMDC();

    const doctor = {
      name: 'Test Doctor',
      email,
      phone,
      cnic,
      idType: 'cnic',
      password,
      gender: 'male',
      dob: '1990-01-01',
      specialization: 'General Physician',
      experience: '5',
      pmdcNumber,
      bio: 'This is a test doctor bio with more than one hundred and fifty characters so the schema validator accepts it easily during testing. It contains a detailed description of the doctor experience, qualifications, and approach to patient care. End.',
      clinicName: 'Test Clinic',
      consultationFee: '1000',
      city: 'Lahore',
      address: '123 Test Street, Lahore',
      addressData: JSON.stringify({ address: '123 Test Street, Lahore' }),
      coordinates: JSON.stringify([74.3587, 31.5204]),
      clinicType: 'single',
      visitDuration: '20',
      timings: JSON.stringify({
        monday: { start: '09:00', end: '17:00', isAvailable: true, slotLimit: 1 },
        tuesday: { start: '09:00', end: '17:00', isAvailable: true, slotLimit: 1 },
        wednesday: { start: '09:00', end: '17:00', isAvailable: true, slotLimit: 1 },
        thursday: { start: '09:00', end: '17:00', isAvailable: true, slotLimit: 1 },
        friday: { start: '09:00', end: '17:00', isAvailable: true, slotLimit: 1 },
        saturday: { start: '10:00', end: '14:00', isAvailable: true, slotLimit: 1 },
        sunday: { start: '', end: '', isAvailable: false, slotLimit: 1 },
      }),
      terms: 'true',
    };

    const signup = await request.post(`${API_URL}/api/doctor/signup`, {
      multipart: doctor,
      headers: {
        'X-Forwarded-For': randomIP(),
      },
    });

    expect(signup.status()).toBe(201);
    const signupBody = await signup.json();
    expect(signupBody.success).toBe(true);

    await approveDoctor(request, signupBody.data.id);

    await page.goto(`${BASE_URL}/doctor/login`);
    await page.getByPlaceholder('doctor@example.com').fill(email);
    await page.getByPlaceholder('••••••••').fill(password);
    await page.getByRole('button', { name: /Enter Clinical Portal/i }).click();

    await expect(page).toHaveURL(`${BASE_URL}/doctor/home`);
    await expect(page.getByRole('button', { name: /Dashboard/i })).toBeVisible();
  });
});
