import axios from "axios";

export const USER_SERVICE_URL =
  process.env.NEXT_PUBLIC_USER_SERVICE_URL || "http://localhost:4000";
export const VEHICLE_SERVICE_URL =
  process.env.NEXT_PUBLIC_VEHICLE_SERVICE_URL || "http://localhost:4001";

export const api = axios.create({
  baseURL: USER_SERVICE_URL,
});
