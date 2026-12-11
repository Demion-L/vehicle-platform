"use client";

import VehicleForm from "@/components/VehicleForm";

export default function NewVehiclePage() {
  return (
    <div className="max-w-lg mx-auto space-y-4">
      <h1 className="text-2xl font-bold">Create New Vehicle</h1>
      <VehicleForm />
    </div>
  );
}
