/* oxlint-disable t3code/no-untranslated-copy -- CompanyOS Studio Culture & Bar Raiser panel is authored natively in Spanish for this fork */
import { useState } from "react";
import { FlameIcon, ShieldCheckIcon, SwordsIcon } from "lucide-react";

import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import {
  companyOsApi,
  type CompanyOsAggressionLevel,
  type CompanyOsCulture,
  type CompanyOsOverview,
} from "./companyOsApi";

const AGGRESSION_LABELS: Record<CompanyOsAggressionLevel, string> = {
  conservative: "Conservador",
  calibrated: "Agresividad Calibrada por Evidencia",
  aggressive: "Máxima Agresividad",
};

function linesToArray(text: string): string[] {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
}

export function CompanyOsCulturePanel({
  companySlug,
  culture,
  barRaiserStats,
  onSaved,
  onOpenBarRaiser,
}: {
  companySlug: string;
  culture: CompanyOsCulture;
  barRaiserStats?: CompanyOsOverview["barRaiserStats"];
  onSaved: () => Promise<void>;
  onOpenBarRaiser?: (agentSlug: string) => void;
}) {
  const [operatingModel, setOperatingModel] = useState(culture.operatingModel);
  const [aggressionLevel, setAggressionLevel] = useState<CompanyOsAggressionLevel>(
    culture.aggressionLevel,
  );
  const [currentBottleneck, setCurrentBottleneck] = useState(culture.currentBottleneck);
  const [pivotMandate, setPivotMandate] = useState(culture.pivotMandate);
  const [principlesText, setPrinciplesText] = useState(culture.principles.join("\n"));
  const [evidenceStandard, setEvidenceStandard] = useState(culture.evidenceStandard);
  const [killCriteriaDefault, setKillCriteriaDefault] = useState(culture.killCriteriaDefault);
  const [barRaiserProtocolText, setBarRaiserProtocolText] = useState(
    culture.barRaiserProtocol.join("\n"),
  );
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const handleSave = async () => {
    setSaving(true);
    setErrMsg(null);
    setFeedback(null);
    try {
      await companyOsApi.updateCulture(companySlug, {
        operatingModel: operatingModel.trim(),
        aggressionLevel,
        currentBottleneck: currentBottleneck.trim(),
        pivotMandate: pivotMandate.trim(),
        principles: linesToArray(principlesText),
        evidenceStandard: evidenceStandard.trim(),
        killCriteriaDefault: killCriteriaDefault.trim(),
        barRaiserProtocol: linesToArray(barRaiserProtocolText),
      });
      await onSaved();
      setFeedback(
        "Cultura operativa y protocolo del Bar Raiser guardados (inyectados a todos los bots).",
      );
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Bar Raiser & Culture Telemetry Header */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-card p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <SwordsIcon className="size-3.5 text-warning" />
              Bar Raiser (Red-Team)
            </span>
            <Badge variant={barRaiserStats?.active ? "success" : "warning"}>
              {barRaiserStats?.active ? "Activo" : "Sin configurar"}
            </Badge>
          </div>
          <p className="text-xs font-medium">
            {barRaiserStats?.agentName ?? culture.barRaiserSlug}
          </p>
          <p className="text-2xs text-muted-foreground">
            Modelo challenger:{" "}
            <span className="font-mono">
              {barRaiserStats?.provider && barRaiserStats?.model
                ? `${barRaiserStats.provider}/${barRaiserStats.model}`
                : "Sin asignar"}
            </span>
          </p>
          {barRaiserStats?.active && onOpenBarRaiser ? (
            <Button
              size="xs"
              variant="outline"
              className="mt-1 w-fit"
              onClick={() => onOpenBarRaiser(barRaiserStats.agentSlug)}
            >
              Editar Bar Raiser
            </Button>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-card p-4">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <FlameIcon className="size-3.5 text-warning" />
            Modo de Agresividad
          </span>
          <Badge
            variant={aggressionLevel === "calibrated" ? "success" : "warning"}
            className="w-fit"
          >
            {AGGRESSION_LABELS[aggressionLevel]}
          </Badge>
          <p className="text-2xs text-muted-foreground">
            Críticas en War-Room: <strong>{barRaiserStats?.critiquesCount ?? 0}</strong> ·
            Revisiones forzadas: <strong>{barRaiserStats?.revisionsTriggered ?? 0}</strong>
          </p>
        </div>

        <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-card p-4">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <ShieldCheckIcon className="size-3.5 text-success" />
            Cuello de Botella #1 Activo
          </span>
          <p className="text-xs text-foreground/90">
            {currentBottleneck || "Sin definir aún: defínelo abajo para enfocar a todos los bots."}
          </p>
        </div>
      </div>

      {errMsg ? (
        <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive-foreground">
          {errMsg}
        </div>
      ) : null}
      {feedback ? (
        <div className="rounded-md border border-success/40 bg-success/10 px-3 py-2 text-xs text-success-foreground">
          {feedback}
        </div>
      ) : null}

      {/* Editable Culture & Processes Form */}
      <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="flex flex-col gap-1 md:col-span-2">
            <label className="text-xs font-medium text-muted-foreground">
              Modelo Operativo y Estándar del Equipo
            </label>
            <Input
              value={operatingModel}
              onChange={(e) => setOperatingModel(e.currentTarget.value)}
              placeholder="Ej. Performance Admissions Agency ($200K/yr Standard)"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-muted-foreground">
              Nivel de Agresividad Calibrada
            </label>
            <select
              className="h-8 rounded-md border border-input bg-background px-2 text-sm"
              value={aggressionLevel}
              onChange={(e) =>
                setAggressionLevel(e.currentTarget.value as CompanyOsAggressionLevel)
              }
            >
              <option value="calibrated">Calibrada por Evidencia (Recomendado)</option>
              <option value="aggressive">Agresiva (Máxima presión de pivote)</option>
              <option value="conservative">Conservadora</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-muted-foreground">
            Cuello de Botella #1 Actual (Teoría de Restricciones: todo lo que no lo mueva se
            congela)
          </label>
          <Textarea
            rows={2}
            value={currentBottleneck}
            onChange={(e) => setCurrentBottleneck(e.currentTarget.value)}
            placeholder="Ej. Conversión de conversación WhatsApp a visita agendada en 4% (82.5% abandono)..."
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-muted-foreground">
            Mandato de Pivote (Cuándo deben proponer APAGAR / MATAR una estrategia)
          </label>
          <Textarea
            rows={2}
            value={pivotMandate}
            onChange={(e) => setPivotMandate(e.currentTarget.value)}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-muted-foreground">
              Principios Operativos (1 por línea, inyectados a cada bot)
            </label>
            <Textarea
              rows={6}
              value={principlesText}
              onChange={(e) => setPrinciplesText(e.currentTarget.value)}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-muted-foreground">
              Protocolo del Bar Raiser (1 regla por línea)
            </label>
            <Textarea
              rows={6}
              value={barRaiserProtocolText}
              onChange={(e) => setBarRaiserProtocolText(e.currentTarget.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-muted-foreground">
              Estándar Anti-Alucinación (Regla de Evidencia Dura)
            </label>
            <Textarea
              rows={3}
              value={evidenceStandard}
              onChange={(e) => setEvidenceStandard(e.currentTarget.value)}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-muted-foreground">
              Kill Criteria por Defecto (48–72h)
            </label>
            <Textarea
              rows={3}
              value={killCriteriaDefault}
              onChange={(e) => setKillCriteriaDefault(e.currentTarget.value)}
            />
          </div>
        </div>

        <div className="flex justify-end">
          <Button size="sm" disabled={saving} onClick={() => void handleSave()}>
            {saving ? "Guardando..." : "Guardar Cultura & Estándar"}
          </Button>
        </div>
      </div>
    </div>
  );
}
