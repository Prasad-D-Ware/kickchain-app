const { withXcodeProject } = require("@expo/config-plugins");

const PHASE_NAME = "[Expo] Copy Embedded Framework dSYMs";

/**
 * Ensures embedded prebuilt frameworks (React, Hermes, ExpoImage, SDWebImage, etc.)
 * have matching dSYMs in the archive so Xcode distribution validation succeeds.
 */
const withIosEmbeddedFrameworkDsyms = (config) => {
  return withXcodeProject(config, (cfg) => {
    const project = cfg.modResults;
    const phases =
      project.hash.project.objects.PBXShellScriptBuildPhase || {};

    for (const key of Object.keys(phases)) {
      const phase = phases[key];
      if (!phase || typeof phase !== "object") continue;

      const name = (phase.name || "").replace(/^"|"$/g, "");
      if (name === PHASE_NAME) {
        return cfg;
      }
    }

    const target = project.getFirstTarget().uuid;
    const { uuid } = project.addBuildPhase(
      [],
      "PBXShellScriptBuildPhase",
      PHASE_NAME,
      target,
      {
        shellPath: "/bin/bash",
        shellScript:
          'bash "${PROJECT_DIR}/../scripts/ios-copy-embedded-framework-dsyms.sh"\n',
      },
    );

    const phase = project.hash.project.objects.PBXShellScriptBuildPhase[uuid];
    if (phase) {
      phase.runOnlyForDeploymentPostprocessing = 1;
      phase.alwaysOutOfDate = 1;
    }

    return cfg;
  });
};

module.exports = withIosEmbeddedFrameworkDsyms;
