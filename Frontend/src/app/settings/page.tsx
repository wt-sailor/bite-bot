"use client";

import React, { useState, useEffect } from "react";
import {
  ShieldCheck,
  Key,
  Cpu,
  Globe,
  Eye,
  EyeOff,
  Save,
  Activity,
  CheckCircle2,
  Trash2,
  Plus,
  User,
  UserCheck,
} from "lucide-react";
import { PageContainer } from "@/components/common/PageContainer";
import { PageHeader } from "@/components/common/PageHeader";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import {
  useProfile,
  useUpdateProfile,
  useAiConfigs,
  useCreateAiConfig,
  useActivateAiConfig,
  useDeleteAiConfig,
  useTestConnection,
} from "@/hooks/useUser";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import * as Dialog from "@radix-ui/react-dialog";

export default function SettingsPage() {
  // Query Profile
  const { data: profile, isLoading: isLoadingProfile } = useProfile();
  const updateProfileMutation = useUpdateProfile();

  // Saved AI presets query/mutations
  const { data: savedConfigs = [], isLoading: isLoadingConfigs } =
    useAiConfigs();
  const createConfigMutation = useCreateAiConfig();
  const activateConfigMutation = useActivateAiConfig();
  const deleteConfigMutation = useDeleteAiConfig();
  const testConnectionMutation = useTestConnection();

  // Profile Form States
  const PROTEIN_OPTIONS = [
    { value: "chicken", label: "Chicken & Poultry" },
    { value: "mutton", label: "Mutton & Lamb" },
    { value: "fish", label: "Fish & Seafood" },
    { value: "eggs", label: "Eggs" },
    { value: "dairy", label: "Dairy (Milk, Butter, Cheese)" },
    { value: "beef", label: "Beef / Steak" },
    { value: "pork", label: "Pork / Bacon" },
  ];

  const [profileName, setProfileName] = useState("");
  const [dietType, setDietType] = useState("none"); // 'none' | 'veg' | 'vegan' | 'custom'
  const [allowedProteins, setAllowedProteins] = useState<string[]>([]);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  // Sync profile details on load
  useEffect(() => {
    if (profile) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setProfileName(profile.name || "");
      const pref = profile.dietaryPreference || "none";
      if (pref === "none" || pref === "veg" || pref === "vegan") {
        setDietType(pref);
        if (pref === "veg") {
          setAllowedProteins(["dairy"]);
        } else if (pref === "vegan") {
          setAllowedProteins([]);
        } else {
          setAllowedProteins([
            "chicken",
            "mutton",
            "fish",
            "beef",
            "pork",
            "eggs",
            "dairy",
          ]);
        }
      } else if (pref.startsWith("custom:")) {
        setDietType("custom");
        const parsed = pref
          .replace("custom:", "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        setAllowedProteins(parsed);
      } else {
        // Fallback for older legacy string presets
        setDietType("custom");
        if (pref === "seafood") {
          setAllowedProteins(["fish", "eggs", "dairy"]);
        } else if (pref === "indian-non-veg") {
          setAllowedProteins(["chicken", "mutton", "fish", "eggs", "dairy"]);
        } else if (pref === "non-veg") {
          setAllowedProteins([
            "chicken",
            "mutton",
            "fish",
            "beef",
            "pork",
            "eggs",
            "dairy",
          ]);
        }
      }
    }
  }, [profile]);

  const handleToggleProtein = (protein: string) => {
    if (allowedProteins.includes(protein)) {
      setAllowedProteins(allowedProteins.filter((p) => p !== protein));
    } else {
      setAllowedProteins([...allowedProteins, protein]);
    }
  };

  const provider = "custom";
  const isSaving = createConfigMutation.isPending;
  const isTesting = testConnectionMutation.isPending;
  const isUpdatingProfile = updateProfileMutation.isPending;

  // Add new config states
  const [showAddForm, setShowAddForm] = useState(false);
  const [name, setName] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [baseUrl, setBaseUrl] = useState("");
  const [model, setModel] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [setAsActive, setSetAsActive] = useState(true);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [configToDelete, setConfigToDelete] = useState<any | null>(null);

  const handleDeleteConfirm = () => {
    if (configToDelete) {
      deleteConfigMutation.mutate(configToDelete.id, {
        onSuccess: () => {
          setConfigToDelete(null);
        },
      });
    }
  };

  // Save Profile Preferences
  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileName.trim()) {
      toast.error("Name is required.");
      return;
    }

    let finalPreference = dietType;
    if (dietType === "custom") {
      finalPreference = `custom:${allowedProteins.join(",")}`;
    }

    updateProfileMutation.mutate({
      name: profileName.trim(),
      dietaryPreference: finalPreference,
    });
  };

  // Update Password
  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      toast.error("Current password is required.");
      return;
    }
    if (!newPassword) {
      toast.error("New password is required.");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match!");
      return;
    }

    updateProfileMutation.mutate(
      {
        currentPassword,
        newPassword,
      },
      {
        onSuccess: () => {
          setCurrentPassword("");
          setNewPassword("");
          setConfirmPassword("");
        },
      },
    );
  };

  // Connection testing for the form inputs
  const handleTestConnection = () => {
    testConnectionMutation.mutate({
      aiProvider: provider,
      aiApiKey: apiKey,
      aiBaseUrl: baseUrl || undefined,
      aiModel: model || undefined,
    });
  };

  // Submit new configuration
  const handleAddConfig = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    createConfigMutation.mutate(
      {
        name: name.trim(),
        aiProvider: provider,
        aiApiKey: apiKey || undefined,
        aiBaseUrl: baseUrl.trim() || undefined,
        aiModel: model.trim() || undefined,
        isActive: setAsActive,
      },
      {
        onSuccess: () => {
          setName("");
          setApiKey("");
          setBaseUrl("");
          setModel("");
          setSetAsActive(true);
          setShowAddForm(false);
        },
      },
    );
  };

  const isSystemDefaultActive = !savedConfigs.some((c) => c.isActive);

  return (
    <PageContainer>
      {/* Background glow decoration */}
      <div
        className="pointer-events-none absolute right-10 top-10 h-72 w-72 rounded-full bg-orange-400/5 blur-3xl dark:bg-orange-500/5"
        aria-hidden="true"
      />

      <PageHeader
        title="Settings & Preferences"
        description="Customize your personal chef profile, dietary habits, security, and AI integrations."
      />

      <div className="space-y-8">
        {/* PROFILE SETTINGS SECTION */}
        <div className="bg-white border border-stone-200 rounded-2xl p-6 dark:border-zinc-800 dark:bg-zinc-950 shadow-sm space-y-5">
          <div className="flex items-center gap-2 text-orange-600 dark:text-orange-400 font-semibold text-sm">
            <User className="h-4.5 w-4.5" />
            <span>Profile Customization</span>
          </div>

          {isLoadingProfile ? (
            <div className="space-y-4">
              <LoadingSkeleton className="h-10 w-full rounded-lg" />
              <LoadingSkeleton className="h-10 w-full rounded-lg" />
            </div>
          ) : (
            <form onSubmit={handleSaveProfile} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                {/* Name */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-500">
                    Display Name *
                  </label>
                  <Input
                    placeholder="Chef Master"
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    required
                    disabled={isUpdatingProfile}
                  />
                </div>

                {/* Dietary Preference Selector */}
                <div className="space-y-4 sm:col-span-2">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-500">
                      Diet Type
                    </label>
                    <Select
                      value={dietType}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDietType(val);
                        if (val === "veg") {
                          setAllowedProteins(["dairy"]);
                        } else if (val === "vegan") {
                          setAllowedProteins([]);
                        } else if (val === "none") {
                          setAllowedProteins([
                            "chicken",
                            "mutton",
                            "fish",
                            "beef",
                            "pork",
                            "eggs",
                            "dairy",
                          ]);
                        }
                      }}
                      disabled={isUpdatingProfile}
                      options={[
                        { value: "none", label: "None (Eat Anything)" },
                        { value: "veg", label: "Vegetarian" },
                        { value: "vegan", label: "Vegan" },
                        { value: "custom", label: "Custom / Flexitarian" },
                      ]}
                    />
                  </div>

                  {/* Checkbox grid of allowed items */}
                  <div className="bg-orange-50/15 border border-stone-200/60 rounded-xl p-4 dark:border-zinc-800/80 dark:bg-zinc-900/10 space-y-3">
                    <h5 className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
                      Allowed Foods & Proteins
                    </h5>

                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      {PROTEIN_OPTIONS.map((opt) => {
                        const isChecked = allowedProteins.includes(opt.value);
                        const isDisabled =
                          isUpdatingProfile ||
                          dietType === "vegan" ||
                          dietType === "veg" ||
                          dietType === "none";

                        return (
                          <label
                            key={opt.value}
                            className={cn(
                              "flex items-center gap-2 text-xs font-semibold select-none transition-all p-2 rounded-lg border",
                              isChecked
                                ? "bg-orange-50/50 border-orange-200 text-orange-850 dark:bg-orange-950/10 dark:border-orange-900/40 dark:text-orange-350"
                                : "bg-white border-stone-200 text-stone-500 dark:bg-zinc-950 dark:border-zinc-900 dark:text-zinc-500",
                              isDisabled
                                ? "opacity-60 cursor-not-allowed"
                                : "cursor-pointer hover:border-orange-200",
                            )}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              disabled={isDisabled}
                              onChange={() => handleToggleProtein(opt.value)}
                              className="rounded border-stone-300 text-orange-600 focus:ring-orange-500 h-3.5 w-3.5"
                            />
                            <span>{opt.label}</span>
                          </label>
                        );
                      })}
                    </div>

                    {dietType !== "custom" && (
                      <p className="text-[10px] text-stone-400 dark:text-zinc-550 italic">
                        Selections are pre-configured based on your general Diet
                        Type. Choose &ldquo;Custom / Flexitarian&rdquo; to
                        toggle specific foods individually.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Submit Profile */}
              <div className="flex justify-end pt-2">
                <Button
                  type="submit"
                  isLoading={isUpdatingProfile}
                  disabled={isUpdatingProfile}
                  className="bg-orange-600 hover:bg-orange-700 text-white cursor-pointer gap-2"
                >
                  <UserCheck className="h-4 w-4" />
                  Save Profile Settings
                </Button>
              </div>
            </form>
          )}
        </div>

        {/* SECURITY SETTINGS SECTION */}
        <div className="bg-white border border-stone-200 rounded-2xl p-6 dark:border-zinc-800 dark:bg-zinc-950 shadow-sm space-y-5">
          <div className="flex items-center gap-2 text-orange-600 dark:text-orange-400 font-semibold text-sm">
            <Key className="h-4.5 w-4.5" />
            <span>Security Settings</span>
          </div>

          <form onSubmit={handleUpdatePassword} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold text-stone-500">
                  Current Password *
                </label>
                <div className="relative">
                  <Input
                    type={showCurrentPassword ? "text" : "password"}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    disabled={isUpdatingProfile}
                    placeholder="••••••••"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-stone-400"
                  >
                    {showCurrentPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold text-stone-500">
                  New Password *
                </label>
                <div className="relative">
                  <Input
                    type={showNewPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    disabled={isUpdatingProfile}
                    placeholder="••••••••"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-stone-400"
                  >
                    {showNewPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold text-stone-500">
                  Confirm New Password *
                </label>
                <Input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={isUpdatingProfile}
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>

            {/* Submit Password */}
            <div className="flex justify-end pt-2">
              <Button
                type="submit"
                isLoading={isUpdatingProfile}
                disabled={isUpdatingProfile}
                className="bg-orange-600 hover:bg-orange-700 text-white cursor-pointer gap-2"
              >
                <ShieldCheck className="h-4 w-4" />
                Change Password
              </Button>
            </div>
          </form>
        </div>

        {/* AI INTEGRATIONS SECTION */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-stone-800 uppercase tracking-wider dark:text-zinc-300">
              Active Gateways
            </h3>
            {!showAddForm && (
              <Button
                onClick={() => setShowAddForm(true)}
                size="sm"
                className="flex items-center gap-1.5 bg-orange-600 hover:bg-orange-700 text-white cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Add Integration
              </Button>
            )}
          </div>

          {isLoadingConfigs ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <LoadingSkeleton className="h-44 w-full rounded-2xl" />
              <LoadingSkeleton className="h-44 w-full rounded-2xl" />
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {/* 1. Permanent System Default configuration */}
              <div
                className={cn(
                  "relative flex flex-col justify-between p-5 rounded-2xl border bg-white shadow-sm transition-all duration-200 cursor-pointer dark:bg-zinc-950",
                  isSystemDefaultActive
                    ? "border-orange-500 ring-2 ring-orange-500/20"
                    : "border-stone-200 hover:border-orange-200 hover:shadow-md dark:border-zinc-800 dark:hover:border-zinc-700",
                )}
                onClick={() => {
                  if (!isSystemDefaultActive) {
                    activateConfigMutation.mutate(0);
                  }
                }}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-bold text-sm text-stone-900 dark:text-zinc-100">
                        Hosted Chef Engine
                      </h4>
                      <p className="text-[10px] font-semibold text-stone-400 dark:text-zinc-550 uppercase tracking-wider mt-0.5">
                        System Default Fallback
                      </p>
                    </div>
                    {isSystemDefaultActive ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                        <CheckCircle2 className="h-3 w-3" /> Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-bold text-stone-500 dark:bg-zinc-900 dark:text-zinc-450">
                        Standby
                      </span>
                    )}
                  </div>

                  <div className="space-y-1 text-xs text-stone-500 dark:text-zinc-400 pt-1">
                    <div className="flex items-center gap-1.5">
                      <Globe className="h-3.5 w-3.5 text-stone-400 shrink-0" />
                      <span className="truncate">Default Cloud Gateway</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Cpu className="h-3.5 w-3.5 text-stone-400 shrink-0" />
                      <span className="truncate">
                        Llama 3.3 70B (Or env configured)
                      </span>
                    </div>
                  </div>
                </div>

                {!isSystemDefaultActive && (
                  <div className="mt-4 pt-3 border-t border-stone-100 dark:border-zinc-900">
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full h-8 text-[11px] font-semibold border-orange-200 text-orange-600 hover:bg-orange-50/50"
                      onClick={(e) => {
                        e.stopPropagation();
                        activateConfigMutation.mutate(0);
                      }}
                    >
                      Use System Default
                    </Button>
                  </div>
                )}
              </div>

              {/* 2. User created custom configurations */}
              {savedConfigs.map((config) => {
                const isActive = config.isActive;
                return (
                  <div
                    key={config.id}
                    className={cn(
                      "relative flex flex-col justify-between p-5 rounded-2xl border bg-white shadow-sm transition-all duration-200 cursor-pointer dark:bg-zinc-950",
                      isActive
                        ? "border-orange-500 ring-2 ring-orange-500/20"
                        : "border-stone-200 hover:border-orange-200 hover:shadow-md dark:border-zinc-800 dark:hover:border-zinc-700",
                    )}
                    onClick={() => {
                      if (!isActive) {
                        activateConfigMutation.mutate(config.id);
                      }
                    }}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className="font-bold text-sm text-stone-900 dark:text-zinc-100 truncate">
                            {config.name}
                          </h4>
                          <p className="text-[10px] font-semibold text-stone-400 dark:text-zinc-550 uppercase tracking-wider mt-0.5">
                            Custom Endpoint
                          </p>
                        </div>
                        {isActive ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                            <CheckCircle2 className="h-3 w-3" /> Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-bold text-stone-500 dark:bg-zinc-900 dark:text-zinc-450">
                            Standby
                          </span>
                        )}
                      </div>

                      <div className="space-y-1 text-xs text-stone-500 dark:text-zinc-400 pt-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Globe className="h-3.5 w-3.5 text-stone-400 shrink-0" />
                          <span className="truncate">{config.aiBaseUrl}</span>
                        </div>
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Cpu className="h-3.5 w-3.5 text-stone-400 shrink-0" />
                          <span className="truncate">{config.aiModel}</span>
                        </div>
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Key className="h-3.5 w-3.5 text-stone-400 shrink-0" />
                          <span className="truncate">{config.aiApiKey}</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-stone-100 dark:border-zinc-900 flex gap-2">
                      {!isActive ? (
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1 h-8 text-[11px] font-semibold border-orange-200 text-orange-600 hover:bg-orange-50/50"
                          onClick={(e) => {
                            e.stopPropagation();
                            activateConfigMutation.mutate(config.id);
                          }}
                        >
                          Use Gateway
                        </Button>
                      ) : (
                        <div className="flex-1 h-8 text-[11px] text-stone-400 flex items-center justify-center font-semibold italic">
                          Currently Active
                        </div>
                      )}

                      <Button
                        variant="outline"
                        size="icon"
                        className="bg-transparent h-8 w-8 shrink-0 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 border-stone-200 dark:border-zinc-800"
                        onClick={(e) => {
                          e.stopPropagation();
                          setConfigToDelete(config);
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <Dialog.Root open={showAddForm} onOpenChange={setShowAddForm}>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm transition-opacity" />
            <Dialog.Content
              onPointerDownOutside={(e) => e.preventDefault()}
              className="fixed left-1/2 top-1/2 z-50 w-full max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-stone-200 bg-white p-6 shadow-xl transition-all duration-200 dark:border-zinc-800 dark:bg-zinc-950 focus:outline-none"
            >
              <div className="flex items-center justify-between pb-3 border-b border-orange-50 dark:border-zinc-900">
                <Dialog.Title className="flex items-center gap-2 text-orange-600 dark:text-orange-400 font-bold text-sm">
                  <Plus className="h-4.5 w-4.5" />
                  <span>Add Custom AI Integration</span>
                </Dialog.Title>
                <button
                  onClick={() => setShowAddForm(false)}
                  className="text-stone-400 hover:text-stone-600 text-xs font-semibold"
                >
                  Cancel
                </button>
              </div>

              <form
                onSubmit={handleAddConfig}
                className="space-y-4 mt-4"
                autoComplete="off"
              >
                {/* Dummy hidden credentials elements to intercept browser autofill */}
                <input
                  type="text"
                  className="sr-only"
                  aria-hidden="true"
                  autoComplete="username"
                  tabIndex={-1}
                />
                <input
                  type="password"
                  className="sr-only"
                  aria-hidden="true"
                  autoComplete="current-password"
                  tabIndex={-1}
                />

                {/* Integration Name */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-500">
                    Integration Name *
                  </label>
                  <Input
                    placeholder="e.g. My OpenRouter, Local Ollama"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    disabled={isSaving || isTesting}
                    autoComplete="new-password"
                  />
                </div>

                {/* API Key */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-500">
                    API Authorization Key
                  </label>
                  <div className="relative">
                    <Input
                      placeholder="sk-..."
                      type={showKey ? "text" : "password"}
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      disabled={isSaving || isTesting}
                      className="pr-10"
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey(!showKey)}
                      className="absolute inset-y-0 right-0 flex items-center pr-3 text-stone-400 hover:text-stone-600 dark:hover:text-zinc-200"
                    >
                      {showKey ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  {/* Base URL (Endpoints) */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-500">
                      API Endpoint (Base URL)
                    </label>
                    <Input
                      placeholder="e.g. https://openrouter.ai/api/v1"
                      value={baseUrl}
                      onChange={(e) => setBaseUrl(e.target.value)}
                      disabled={isSaving || isTesting}
                    />
                  </div>

                  {/* Model Name */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-500">
                      Model Identifier
                    </label>
                    <Input
                      placeholder="e.g. google/gemini-2.5-flash"
                      value={model}
                      onChange={(e) => setModel(e.target.value)}
                      disabled={isSaving || isTesting}
                    />
                  </div>
                </div>

                {/* Set Active Checkbox */}
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="setActiveCheckbox"
                    checked={setAsActive}
                    onChange={(e) => setSetAsActive(e.target.checked)}
                    disabled={isSaving || isTesting}
                    className="rounded border-stone-300 text-orange-600 focus:ring-orange-500 h-4 w-4"
                  />
                  <label
                    htmlFor="setActiveCheckbox"
                    className="text-xs text-stone-600 dark:text-zinc-400 font-semibold cursor-pointer"
                  >
                    Activate this configuration immediately upon saving
                  </label>
                </div>

                {/* Form Controls */}
                <div className="flex justify-end gap-3 pt-3 border-t border-orange-50 dark:border-zinc-900">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleTestConnection}
                    disabled={isSaving || isTesting || !apiKey}
                    isLoading={isTesting}
                    className="gap-2 border-orange-200 hover:bg-orange-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
                  >
                    <Activity className="h-4 w-4 text-orange-500" />
                    Test Connection
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSaving || isTesting || !name.trim()}
                    isLoading={isSaving}
                    className="gap-2 bg-orange-600 hover:bg-orange-700 text-white cursor-pointer"
                  >
                    <Save className="h-4 w-4" />
                    Save Integration
                  </Button>
                </div>
              </form>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </div>

      <ConfirmDialog
        isOpen={configToDelete !== null}
        onOpenChange={(isOpen) => !isOpen && setConfigToDelete(null)}
        title="Delete AI Integration"
        description={`Are you sure you want to delete "${configToDelete?.name || "this configuration"}"? This action cannot be undone.`}
        cancelText="Cancel"
        confirmText="Delete permanently"
        onConfirm={handleDeleteConfirm}
        isLoading={deleteConfigMutation.isPending}
        variant="destructive"
      />
    </PageContainer>
  );
}
