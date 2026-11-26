import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { accountApi, type AddressInput, type PreferencesPatch } from "./api";
import { USE_BACKEND_ACCOUNT } from "@/lib/flags";

export const accountKeys = {
  me: ["account", "me"] as const,
  addresses: ["account", "addresses"] as const,
  preferences: ["account", "preferences"] as const,
};

const onError = (e: Error) => toast.error(e.message || "Something went wrong");

/** All queries are disabled when the backend flag is off, so dummy mode never calls the API. */
export const useMe = () => useQuery({ queryKey: accountKeys.me, queryFn: accountApi.getMe, enabled: USE_BACKEND_ACCOUNT });

export function useUpdateMe() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: accountApi.updateMe,
    onSuccess: (data) => { qc.setQueryData(accountKeys.me, data); toast.success("Profile updated"); },
    onError,
  });
}

export function useUploadAvatar() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: accountApi.uploadAvatar,
    onSuccess: () => { qc.invalidateQueries({ queryKey: accountKeys.me }); toast.success("Profile photo updated"); },
    onError,
  });
}

export const useChangePassword = () =>
  useMutation({ mutationFn: accountApi.changePassword, onSuccess: () => toast.success("Password changed. Please sign in again on your other devices."), onError });

export const useAddresses = () => useQuery({ queryKey: accountKeys.addresses, queryFn: accountApi.listAddresses, enabled: USE_BACKEND_ACCOUNT });

export function useAddressMutations() {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: accountKeys.addresses });
  return {
    create: useMutation({ mutationFn: (d: AddressInput) => accountApi.createAddress(d), onSuccess: () => { refresh(); toast.success("Address added"); }, onError }),
    update: useMutation({ mutationFn: ({ id, data }: { id: string; data: Partial<AddressInput> }) => accountApi.updateAddress(id, data), onSuccess: () => { refresh(); toast.success("Address updated"); }, onError }),
    remove: useMutation({ mutationFn: (id: string) => accountApi.deleteAddress(id), onSuccess: () => { refresh(); toast.success("Address deleted"); }, onError }),
    makeDefault: useMutation({ mutationFn: (id: string) => accountApi.updateAddress(id, { isDefault: true }), onSuccess: () => { refresh(); toast.success("Default address updated"); }, onError }),
  };
}

export const usePreferences = () => useQuery({ queryKey: accountKeys.preferences, queryFn: accountApi.getPreferences, enabled: USE_BACKEND_ACCOUNT });

export function useUpdatePreferences() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: PreferencesPatch) => accountApi.updatePreferences(patch),
    onSuccess: (data) => qc.setQueryData(accountKeys.preferences, data),
    onError,
  });
}
