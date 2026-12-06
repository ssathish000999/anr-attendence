import { createContext, useCallback, useContext, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient, getApiErrorMessage } from "@/api/client";
import { useAuth } from "@/context/AuthContext";

const EmployeesContext = createContext(null);
export const EMPLOYEES_QUERY_KEY = ["employees"];

export function extractTenDigitPhone(rawPhone) {
  const trimmed = String(rawPhone || "").trim();
  if (!trimmed) return "";
  let digits = trimmed.replace(/[\s\-()]/g, "");
  if (digits.startsWith("+91")) digits = digits.slice(3);
  else if (digits.startsWith("91") && digits.length === 12)
    digits = digits.slice(2);
  else if (digits.startsWith("0") && digits.length === 11)
    digits = digits.slice(1);
  return digits;
}

export function formatPhoneDisplay(tenDigits) {
  const clean = extractTenDigitPhone(tenDigits);
  if (/^\d{10}$/.test(clean)) {
    return `+91 ${clean.slice(0, 5)} ${clean.slice(5)}`;
  }
  return String(tenDigits || "").trim();
}

export function validateLoomNumber(
  rawValue,
  employees,
  editingId = null,
  isRequired = false
) {
  const clean = String(rawValue || "").trim().toUpperCase();
  if (!clean) {
    return isRequired ? "Thari Number is required" : "";
  }
  if (!/^[A-Z0-9-]{1,6}$/.test(clean)) {
    return "1-6 characters: letters, numbers, or hyphen only";
  }
  const duplicate = employees.find(
    (emp) =>
      emp.id !== editingId &&
      String(emp.loomNumber || "").trim().toUpperCase() === clean
  );
  if (duplicate) {
    return `Thari ${clean} already belongs to ${duplicate.name}`;
  }
  return "";
}

export function getNextFreeLoomNumber(employees) {
  let maxNum = 0;
  employees.forEach((emp) => {
    const val = String(emp.loomNumber || "").trim();
    if (/^\d+$/.test(val)) {
      const n = Number(val);
      if (n > maxNum) maxNum = n;
    }
  });
  return String(maxNum + 1);
}

export function validateEmployeeFields(values, employees, editingId = null) {
  const errors = {};
  const loomNumber = String(values.loomNumber || "").trim().toUpperCase();
  const name = (values.name || "").trim();
  const rawPhone = (values.phone || "").trim();
  const address = (values.address || "").trim();

  const loomErr = validateLoomNumber(
    loomNumber,
    employees,
    editingId,
    !editingId
  );
  if (loomErr) errors.loomNumber = loomErr;

  if (!name) errors.name = "Name is required";
  else if (name.length < 2) errors.name = "Name must be at least 2 characters";
  else if (name.length > 60)
    errors.name = "Name must be 60 characters or fewer";

  const normalized = extractTenDigitPhone(rawPhone);
  if (!rawPhone) errors.phone = "Phone number is required";
  else if (!/^\d{10}$/.test(normalized))
    errors.phone = "Enter a valid 10-digit phone number (optional +91)";
  else {
    const duplicate = employees.find(
      (emp) =>
        emp.id !== editingId && extractTenDigitPhone(emp.phone) === normalized
    );
    if (duplicate) {
      errors.phone = `This phone number already belongs to ${duplicate.name}`;
    }
  }

  if (address.length > 150) {
    errors.address = "Address must be 150 characters or fewer";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    cleaned: {
      loomNumber,
      name,
      phone: formatPhoneDisplay(normalized),
      address,
    },
  };
}

export function EmployeesProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  const {
    data: employees = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: EMPLOYEES_QUERY_KEY,
    enabled: isAuthenticated,
    queryFn: async () => {
      const res = await apiClient.get("/employees");
      return res.data.data.employees || [];
    },
    staleTime: 60_000,
  });

  const activeEmployees = useMemo(
    () => employees.filter((emp) => emp.isActive !== false),
    [employees]
  );

  const addMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await apiClient.post("/employees", payload);
      return res.data.data.employee;
    },
    onSuccess: (created) => {
      queryClient.setQueryData(EMPLOYEES_QUERY_KEY, (old = []) => [
        created,
        ...old,
      ]);
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["reports"] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, payload }) => {
      const res = await apiClient.put(`/employees/${id}`, payload);
      return res.data.data.employee;
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(EMPLOYEES_QUERY_KEY, (old = []) =>
        old.map((emp) => (emp.id === updated.id ? updated : emp))
      );
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["reports"] });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async (id) => {
      const res = await apiClient.patch(`/employees/${id}/status`);
      return res.data.data.employee;
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: EMPLOYEES_QUERY_KEY });
      const prev = queryClient.getQueryData(EMPLOYEES_QUERY_KEY);
      queryClient.setQueryData(EMPLOYEES_QUERY_KEY, (old = []) =>
        old.map((emp) =>
          emp.id === id ? { ...emp, isActive: emp.isActive === false } : emp
        )
      );
      return { prev };
    },
    onError: (_err, _id, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(EMPLOYEES_QUERY_KEY, ctx.prev);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: EMPLOYEES_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["reports"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      await apiClient.delete(`/employees/${id}`);
      return id;
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: EMPLOYEES_QUERY_KEY });
      const prev = queryClient.getQueryData(EMPLOYEES_QUERY_KEY);
      queryClient.setQueryData(EMPLOYEES_QUERY_KEY, (old = []) =>
        old.filter((emp) => emp.id !== id)
      );
      return { prev };
    },
    onError: (_err, _id, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(EMPLOYEES_QUERY_KEY, ctx.prev);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: EMPLOYEES_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["reports"] });
    },
  });

  const addEmployee = useCallback(
    async (values) => {
      const check = validateEmployeeFields(values, employees, null);
      if (!check.isValid) return { ok: false, errors: check.errors };
      try {
        const employee = await addMutation.mutateAsync(check.cleaned);
        return { ok: true, employee };
      } catch (err) {
        const msg = getApiErrorMessage(err, "Failed to add employee");
        return {
          ok: false,
          errors: msg.toLowerCase().includes("thari")
            ? { loomNumber: msg }
            : { phone: msg },
        };
      }
    },
    [employees, addMutation]
  );

  const updateEmployee = useCallback(
    async (id, values) => {
      const check = validateEmployeeFields(values, employees, id);
      if (!check.isValid) return { ok: false, errors: check.errors };
      try {
        const employee = await updateMutation.mutateAsync({
          id,
          payload: check.cleaned,
        });
        return { ok: true, employee };
      } catch (err) {
        const msg = getApiErrorMessage(err, "Failed to update employee");
        return {
          ok: false,
          errors: msg.toLowerCase().includes("thari")
            ? { loomNumber: msg }
            : { phone: msg },
        };
      }
    },
    [employees, updateMutation]
  );

  const toggleEmployeeActive = useCallback(
    (id) => toggleMutation.mutateAsync(id),
    [toggleMutation]
  );

  const deleteEmployee = useCallback(
    (id) => deleteMutation.mutateAsync(id),
    [deleteMutation]
  );

  const value = useMemo(
    () => ({
      employees,
      activeEmployees,
      isLoading,
      isError,
      refetch,
      addEmployee,
      updateEmployee,
      toggleEmployeeActive,
      deleteEmployee,
    }),
    [
      employees,
      activeEmployees,
      isLoading,
      isError,
      refetch,
      addEmployee,
      updateEmployee,
      toggleEmployeeActive,
      deleteEmployee,
    ]
  );

  return (
    <EmployeesContext.Provider value={value}>
      {children}
    </EmployeesContext.Provider>
  );
}

export function useEmployees() {
  const ctx = useContext(EmployeesContext);
  if (!ctx) {
    throw new Error("useEmployees must be used inside EmployeesProvider");
  }
  return ctx;
}
