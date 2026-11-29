import type { Role } from "@/lib/auth/roles";
import type { Database } from "@/types/database";

/** Vinculo da pessoa (D44, D58): define o acesso as trilhas, nao as permissoes. */
export type Membership = Database["public"]["Enums"]["membership"];

export const MEMBERSHIPS: Membership[] = ["trainee", "efetivado"];

export const MEMBERSHIP_LABELS: Record<Membership, string> = {
  trainee: "Trainee",
  efetivado: "Efetivado",
};

/** Somente o papel member tem vinculo a escolher (D58). */
export function roleHasMembershipChoice(role: Role): boolean {
  return role === "member";
}

/**
 * Vinculo que vale para o papel: o escolhido para member; responsaveis
 * tecnicos e gerencia sao sempre efetivados (D58). O banco aplica a mesma regra.
 */
export function membershipForRole(role: Role, chosen: Membership): Membership {
  return roleHasMembershipChoice(role) ? chosen : "efetivado";
}

/** Sugestao no formulario de convite: member comeca como trainee. */
export function defaultMembershipForRole(role: Role): Membership {
  return membershipForRole(role, "trainee");
}
