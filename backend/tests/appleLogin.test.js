import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import Patient from '../Models/Patient.js';
import { appleLogin } from '../Controller/appleController.js';
import { __setAppleKeysForTests, APPLE_ISSUER, sha256Hex } from '../utils/appleAuth.js';

// A stand-in for Apple's signing key.
const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const KID = 'test-kid';
const BUNDLE = 'life.doclink.app';
const NONCE = 'a-random-nonce-of-good-length-123';

const appleToken = (claims = {}, { key = privateKey, kid = KID, nonce = NONCE } = {}) =>
    jwt.sign(
        { email: 'sara@example.com', email_verified: 'true', nonce: sha256Hex(nonce), ...claims },
        key,
        { algorithm: 'RS256', keyid: kid, issuer: APPLE_ISSUER, audience: BUNDLE, subject: claims.sub || 'apple-user-1', expiresIn: '5m' },
    );

const call = async (body) => {
    const res = {
        statusCode: 200,
        body: null,
        status(c) { this.statusCode = c; return this; },
        json(b) { this.body = b; return this; },
        cookie() { return this; },
    };
    await appleLogin({ body, headers: { 'user-agent': 'jest' }, ip: '127.0.0.1', get: () => 'jest' }, res);
    return res;
};

let mongoServer;
beforeAll(async () => {
    process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-for-apple-login';
    process.env.APPLE_CLIENT_IDS = BUNDLE;
    __setAppleKeysForTests([{ ...publicKey.export({ format: 'jwk' }), kid: KID, alg: 'RS256', use: 'sig' }]);
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
});
afterAll(async () => {
    __setAppleKeysForTests(null);
    await mongoose.disconnect();
    await mongoServer.stop();
});
beforeEach(() => Patient.deleteMany({}));

describe('Sign in with Apple', () => {
    test('a new person gets a patient account with the name Apple shared', async () => {
        const res = await call({ identityToken: appleToken(), nonce: NONCE, givenName: 'Sara', familyName: 'Ali' });
        expect(res.statusCode).toBe(200);
        expect(res.body.token).toBeTruthy();
        expect(res.body.data.signsInWithApple).toBe(true);
        const p = await Patient.findOne({ appleId: 'apple-user-1' });
        expect(p.name).toBe('Sara Ali');
        expect(p.email).toBe('sara@example.com');
        expect(p.createdVia).toBe('apple');
    });

    test('signing in again finds the same account, even without an email', async () => {
        await call({ identityToken: appleToken(), nonce: NONCE, givenName: 'Sara' });
        const res = await call({ identityToken: appleToken({ email: undefined }), nonce: NONCE });
        expect(res.statusCode).toBe(200);
        expect(await Patient.countDocuments()).toBe(1);
    });

    test('an existing email account is linked, not duplicated', async () => {
        await Patient.create({ name: 'Sara Ali', email: 'sara@example.com', phone: '03001234567', password: 'Secret123', role: 'patient' });
        const res = await call({ identityToken: appleToken(), nonce: NONCE });
        expect(res.statusCode).toBe(200);
        expect(await Patient.countDocuments()).toBe(1);
        expect((await Patient.findOne({ email: 'sara@example.com' })).appleId).toBe('apple-user-1');
    });

    test('rejects forged, replayed, wrong-app and expired tokens', async () => {
        const other = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey;
        const bad = [
            { identityToken: appleToken({}, { key: other }), nonce: NONCE }, // not signed by Apple
            { identityToken: appleToken(), nonce: 'some-other-nonce-value-xyz' }, // replayed elsewhere
            { identityToken: appleToken(), nonce: undefined },
            { identityToken: jwt.sign({ nonce: sha256Hex(NONCE) }, privateKey, { algorithm: 'RS256', keyid: KID, issuer: APPLE_ISSUER, audience: 'com.someone.else', subject: 'x' }), nonce: NONCE },
            { identityToken: jwt.sign({ nonce: sha256Hex(NONCE), exp: Math.floor(Date.now() / 1000) - 60 }, privateKey, { algorithm: 'RS256', keyid: KID, issuer: APPLE_ISSUER, audience: BUNDLE, subject: 'x' }), nonce: NONCE },
            { identityToken: 'not-a-token', nonce: NONCE },
        ];
        for (const body of bad) {
            expect((await call(body)).statusCode).toBe(401);
        }
        expect(await Patient.countDocuments()).toBe(0);
    });

    test('a suspended account cannot sign in this way', async () => {
        await call({ identityToken: appleToken(), nonce: NONCE });
        await Patient.updateOne({ appleId: 'apple-user-1' }, { isSuspended: true });
        expect((await call({ identityToken: appleToken(), nonce: NONCE })).statusCode).toBe(403);
    });
});
