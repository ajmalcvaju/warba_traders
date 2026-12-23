# WARBA TRADERS — Firebase Setup Guide

## 1. Environments
Maintain two separate Firebase projects: `warba-traders-dev` and `warba-traders-prod`. Both should use region `asia-south1` (Mumbai) for Firestore, Cloud Storage, and Cloud Functions 2nd Gen.

## 2. Local Emulator Suite
```bash
npm install -g firebase-tools
firebase login
firebase emulators:start
```
Emulator ports configured in `firebase.json`: Auth `9099`, Functions `5001`, Firestore `8080`, Storage `9199`, UI `4000`.

## 3. Deploying Rules & Indexes (Phase 2 Authorized Only)
```bash
firebase deploy --only firestore:rules,firestore:indexes,storage
```
