"use client";

import { Input } from "@/components/ui/input";
import { INPUT_CLASS } from "../../../_lib/template-form-constants";
import { FormField } from "../form-field";

interface LocationFieldProps {
  value: string;
  onChange: (value: string) => void;
  readOnly?: boolean;
}

export function LocationField({ value, onChange, readOnly = false }: LocationFieldProps) {
  return (
    <FormField label="Morada" htmlFor="template-location" hint="Inclua o edifício, o piso ou a sala, se ajudar.">
      <Input
        id="template-location"
        placeholder="ex.: Rua do Parque 12, 4.º andar"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        readOnly={readOnly}
        className={INPUT_CLASS}
      />
    </FormField>
  );
}
