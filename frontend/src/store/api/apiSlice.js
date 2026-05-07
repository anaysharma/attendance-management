import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export const apiSlice = createApi({
  reducerPath: "api",
  baseQuery: fetchBaseQuery({
    baseUrl: import.meta.env.PROD ? '/api' : import.meta.env.VITE_API_BASE_URL,
    prepareHeaders: (headers, { getState }) => {
      const token = getState().auth.token;
      if (token) {
        headers.set("authorization", `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: ["Attendance", "User"],
  endpoints: (builder) => ({
    login: builder.mutation({
      query: (credentials) => ({
        url: "/auth/login",
        method: "POST",
        body: credentials,
      }),
    }),
    register: builder.mutation({
      query: (userData) => ({
        url: "/auth/register",
        method: "POST",
        body: userData,
      }),
    }),
    punchIn: builder.mutation({
      query: (data) => ({
        url: "/attendance/punch-in",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Attendance"],
    }),
    punchOut: builder.mutation({
      query: (data) => ({
        url: "/attendance/punch-out",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Attendance"],
    }),
    getMyAttendance: builder.query({
      query: (params) => ({
        url: "/attendance/me",
        params,
      }),
      providesTags: ["Attendance"],
    }),
    getTeamAttendance: builder.query({
      query: (params) => ({
        url: "/admin/attendance",
        params,
      }),
      providesTags: ["Attendance"],
    }),
    requestOvertime: builder.mutation({
      query: (data) => ({
        url: "/attendance/overtime",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Attendance"],
    }),
    validateAttendance: builder.mutation({
      query: ({ id, ...data }) => ({
        url: `/admin/attendance/${id}/validate`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["Attendance"],
    }),
    handleOvertime: builder.mutation({
      query: ({ id, ...data }) => ({
        url: `/admin/attendance/${id}/overtime`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["Attendance"],
    }),
    createUser: builder.mutation({
      query: (data) => ({
        url: "/admin/users",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["User"],
    }),
    getAllUsers: builder.query({
      query: (params) => ({
        url: "/admin/users",
        params,
      }),
      providesTags: ["User"],
    }),
    assignTeam: builder.mutation({
      query: (data) => ({
        url: "/admin/assign-team",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["User"],
    }),
  }),
});

export const {
  useLoginMutation,
  useRegisterMutation,
  usePunchInMutation,
  usePunchOutMutation,
  useGetMyAttendanceQuery,
  useGetTeamAttendanceQuery,
  useRequestOvertimeMutation,
  useValidateAttendanceMutation,
  useHandleOvertimeMutation,
  useCreateUserMutation,
  useGetAllUsersQuery,
  useAssignTeamMutation,
} = apiSlice;
