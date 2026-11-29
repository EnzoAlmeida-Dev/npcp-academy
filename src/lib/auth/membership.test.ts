import { describe, expect, it } from "vitest";

import {
  defaultMembershipForRole,
  MEMBERSHIP_LABELS,
  membershipForRole,
  roleHasMembershipChoice,
} from "./membership";

describe("vinculo", () => {
  it("so o membro tem vinculo a escolher (D58)", () => {
    expect(roleHasMembershipChoice("member")).toBe(true);
    expect(roleHasMembershipChoice("reviewer")).toBe(false);
    expect(roleHasMembershipChoice("manager")).toBe(false);
  });

  it("responsavel tecnico e gerencia sao efetivados mesmo se pedirem trainee", () => {
    expect(membershipForRole("member", "trainee")).toBe("trainee");
    expect(membershipForRole("member", "efetivado")).toBe("efetivado");
    expect(membershipForRole("reviewer", "trainee")).toBe("efetivado");
    expect(membershipForRole("manager", "trainee")).toBe("efetivado");
  });

  it("sugere trainee para membro e efetivado para os demais papeis", () => {
    expect(defaultMembershipForRole("member")).toBe("trainee");
    expect(defaultMembershipForRole("reviewer")).toBe("efetivado");
    expect(defaultMembershipForRole("manager")).toBe("efetivado");
  });

  it("tem rotulo para cada vinculo", () => {
    expect(MEMBERSHIP_LABELS).toEqual({ trainee: "Trainee", efetivado: "Efetivado" });
  });
});
