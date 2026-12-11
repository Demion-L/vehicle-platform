"use client";

import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import axios from "axios";
import { VEHICLE_SERVICE_URL } from "@/lib/api";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { VehicleSchema, VehicleFormData } from "@/schemas/vehicle.schema";
import Input from "@/components/UI/Input";

// Empty optional number inputs must become undefined, not NaN / "".
const optionalNumber = (v: unknown) =>
  v === "" || v === null || v === undefined ? undefined : Number(v);

export default function VehicleForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const userIdParam = Number(searchParams.get("user_id"));
  const presetUserId =
    Number.isInteger(userIdParam) && userIdParam > 0 ? userIdParam : undefined;
  const queryClient = useQueryClient();
  const { data: users, isLoading: usersLoading, isError: usersError } = useQuery<
    { id: number; name: string; email: string }[]
  >({
    queryKey: ["users"],
    enabled: !presetUserId,
    queryFn: async () => {
      const res = await axios.get(
        `${process.env.NEXT_PUBLIC_USER_SERVICE_URL}/users`
      );
      return Array.isArray(res.data) ? res.data : [];
    },
  });
  const [serverError, setServerError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<VehicleFormData>({
    resolver: zodResolver(VehicleSchema),
    defaultValues: { user_id: presetUserId },
  });

  const onSubmit = async (data: VehicleFormData) => {
    setServerError(null);
    try {
      // When opened from a user page, the owner is fixed and cannot be overridden.
      const payload = presetUserId ? { ...data, user_id: presetUserId } : data;
      await axios.post(`${VEHICLE_SERVICE_URL}/vehicles`, payload);
      await queryClient.invalidateQueries({ queryKey: ["vehicles"] });
      router.push(presetUserId ? `/users/${presetUserId}` : "/vehicles");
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
      {presetUserId ? (
        <p className="text-sm text-gray-400">
          This vehicle will be added to user #{presetUserId}.
        </p>
      ) : (
        <div className="flex flex-col gap-1">
          <label htmlFor="user_id" className="text-sm text-gray-300">
            Owner (optional)
          </label>
          <select
            id="user_id"
            disabled={usersLoading}
            {...register("user_id", { setValueAs: optionalNumber })}
            className="px-3 py-2 rounded bg-gray-800 border border-gray-700 focus:border-blue-500 outline-none"
          >
            <option value="">
              {usersLoading ? "Loading users..." : "No owner"}
            </option>
            {users?.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.email})
              </option>
            ))}
          </select>
          {usersError && (
            <p className="text-red-400 text-sm">Failed to load users</p>
          )}
          {errors.user_id && (
            <p className="text-red-400 text-sm">{errors.user_id.message}</p>
          )}
        </div>
      )}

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
