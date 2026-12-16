"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import React, { ReactNode, useEffect, useState } from "react";
import { detectCountryCurrency, initCurrencySync, useCurrency } from "@/lib/currency";

interface Props {
  children: ReactNode;
}

function CurrencyBootstrap({ children }: { children: ReactNode }) {
  useCurrency();
  useEffect(() => {
    initCurrencySync();
    void detectCountryCurrency();
  }, []);
  return <>{children}</>;
}

const AppProvider = ({ children }: Props) => {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            refetchOnWindowFocus: false,
          },
        },
      })
  );
  return (
    <QueryClientProvider client={queryClient}>
      <CurrencyBootstrap>{children}</CurrencyBootstrap>
      {/* <Toaster position="top-right" /> */}
    </QueryClientProvider>
  );
};

export default AppProvider;
