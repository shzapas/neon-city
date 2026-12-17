using UnrealBuildTool;
public class NeonCityEditorTarget : TargetRules
{
    public NeonCityEditorTarget(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Editor;
        DefaultBuildSettings = BuildSettingsVersion.Latest;
        ExtraModuleNames.Add("NeonCity");
    }
}
