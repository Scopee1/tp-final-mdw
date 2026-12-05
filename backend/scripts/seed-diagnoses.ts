import mongoose from "mongoose";
import { connectDatabase } from "../src/config/database.js";
import { DiagnosisModel } from "../src/modules/diagnoses/diagnosis.model.js";
import { DSM5_DIAGNOSES } from "./data/diagnoses.js";

await connectDatabase();

const result = await DiagnosisModel.bulkWrite(
  DSM5_DIAGNOSES.map((diagnosis) => ({
    updateOne: { filter: { code: diagnosis.code }, update: { $set: diagnosis }, upsert: true },
  })),
);

console.log(`Diagnoses catalog ready: ${result.upsertedCount} created, ${result.modifiedCount} updated`);
await mongoose.disconnect();
