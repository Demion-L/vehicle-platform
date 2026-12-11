"use client";

import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import axios from "axios";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { VehicleSchema, VehicleFormData } from "@/schemas/vehicle.schema";
import Input from "@/components/UI/Input";

// Empty optional number inputs must become undefined, not NaN / "".
const optionalNumber = (v: unknown) =>
  v === "" || v === null || v === undefined ? undefined : Number(v);

export default function VehicleForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [serverError, setServerError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<VehicleFormData>({
    resolver: zodResolver(VehicleSchema),
  });

  const onSubmit = async (data: VehicleFormData) => {
    setServerError(null);
    try {
      await axios.post("http://localhost:4001/vehicles", data);
      await queryClient.invalidateQueries({ queryKey: ["vehicles"] });
      router.push("/vehicles");
    } catch (e) {
      setServerError(
        axios.isAxiosError(e)
          ? e.message
          : "Something went wrong while creating the vehicle"
      );
    }
  };

  return (
    <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
      <Input label="Make" {...register("make")} error={errors.make} />
      <Input label="Model" {...register("model")} error={errors.model} />
      <Input
        label="Year (optional)"
        type="number"
        {...register("year", { setValueAs: optionalNumber })}
        error={errors.year}
      />
      <Input
        label="User ID (optional)"
        type="number"
        {...register("user_id", { setValueAs: optionalNumber })}
        error={errors.user_id}
      />

      {serverError && <p className="text-red-400 text-sm">{serverError}</p>}

      <button
        disabled={isSubmitting}
        className="bg-blue-600 hover:bg-blue-500 px-4 py-2 rounded disabled:opacity-50"
      >
        {isSubmitting ? "Creating..." : "Create Vehicle"}
      </button>
    </form>
  );
}
