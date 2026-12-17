#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "GameFramework/Pawn.h"
#include "GameFramework/GameModeBase.h"
#include "GameFramework/HUD.h"
#include "NeonWorld.generated.h"

class UCameraComponent;
class USpringArmComponent;
class UStaticMeshComponent;
class UBoxComponent;
class ANeonCar;

UCLASS()
class NEONCITY_API ANeonWalker : public ACharacter
{
    GENERATED_BODY()
public:
    ANeonWalker();
    virtual void SetupPlayerInputComponent(UInputComponent* Input) override;
private:
    UPROPERTY() TObjectPtr<USpringArmComponent> Arm;
    UPROPERTY() TObjectPtr<UCameraComponent> Camera;
    UPROPERTY() TObjectPtr<UStaticMeshComponent> Body;
    void Forward(float Value);
    void Right(float Value);
    void Turn(float Value);
    void Look(float Value);
    void Interact();
    void Range();
    void Fire();
    void Kit1();
    void Kit2();
    void Kit3();
};

UCLASS()
class NEONCITY_API ANeonCar : public APawn
{
    GENERATED_BODY()
public:
    ANeonCar();
    virtual void Tick(float DeltaSeconds) override;
    virtual void SetupPlayerInputComponent(UInputComponent* Input) override;
    void Enter(ANeonWalker* Walker);
    bool IsOccupied() const { return Driver != nullptr; }
private:
    UPROPERTY() TObjectPtr<UBoxComponent> Collision;
    UPROPERTY() TObjectPtr<UStaticMeshComponent> Body;
    UPROPERTY() TObjectPtr<USpringArmComponent> Arm;
    UPROPERTY() TObjectPtr<UCameraComponent> Camera;
    UPROPERTY() TObjectPtr<ANeonWalker> Driver;
    float Throttle=0, Steer=0, Speed=0;
    void SetThrottle(float Value) { Throttle=Value; }
    void SetSteer(float Value) { Steer=Value; }
    void Exit();
};

UCLASS()
class NEONCITY_API ANeonTarget : public AActor
{
    GENERATED_BODY()
public:
    ANeonTarget();
    bool ActivateHit();
    void Restore();
private:
    UPROPERTY() TObjectPtr<UStaticMeshComponent> Mesh;
    FTimerHandle RestoreTimer;
    bool bAvailable=true;
};

UCLASS()
class NEONCITY_API ANeonHUD : public AHUD
{
    GENERATED_BODY()
public:
    virtual void DrawHUD() override;
};

UCLASS()
class NEONCITY_API ANeonGameMode : public AGameModeBase
{
    GENERATED_BODY()
public:
    ANeonGameMode();
    virtual void StartPlay() override;
    virtual void Tick(float DeltaSeconds) override;
    virtual AActor* ChoosePlayerStart_Implementation(AController* Player) override;
    void StartRange(ANeonWalker* Walker);
    void FireRange(ANeonWalker* Walker);
    void SetKit(int32 Index);
    bool InRange(const FVector& Position) const;
    int32 Score=0, Credits=1000, Kit=0, Hits=0, Attempts=0;
    bool bRound=false;
    float Remaining=0;
    FString Message=TEXT("Explore the district. E: car | F: arcade range");
    FString KitName() const;
private:
    float LastPulse=-100;
    bool bBuilt=false;
    void BuildDistrict();
};
