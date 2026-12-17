using UnrealBuildTool;
public class NeonCityTarget : TargetRules
{
    public NeonCityTarget(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Game;
        DefaultBuildSettings = BuildSettingsVersion.Latest;
        ExtraModuleNames.Add("NeonCity");
    }
}
