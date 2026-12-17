#include "NeonWorld.h"
#include "Camera/CameraComponent.h"
#include "GameFramework/SpringArmComponent.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "GameFramework/PlayerController.h"
#include "GameFramework/PlayerStart.h"
#include "Components/CapsuleComponent.h"
#include "Components/BoxComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Components/InputComponent.h"
#include "Components/PointLightComponent.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/SkyLightComponent.h"
#include "Components/TextRenderComponent.h"
#include "Engine/StaticMeshActor.h"
#include "Engine/PointLight.h"
#include "Engine/DirectionalLight.h"
#include "Engine/SkyLight.h"
#include "Components/SkyAtmosphereComponent.h"
#include "CollisionQueryParams.h"
#include "Engine/StaticMesh.h"
#include "Engine/TextRenderActor.h"
#include "Engine/Canvas.h"
#include "Engine/World.h"
#include "EngineUtils.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "UObject/ConstructorHelpers.h"
#include "TimerManager.h"

namespace
{
    void Tint(UStaticMeshComponent* Mesh, const FLinearColor& Color)
    {
        if (Mesh && Mesh->GetMaterial(0))
            if (UMaterialInstanceDynamic* M=Mesh->CreateDynamicMaterialInstance(0))
                M->SetVectorParameterValue(TEXT("Color"),Color);
    }
    ANeonGameMode* Mode(const AActor* A)
    {
        return A && A->GetWorld() ? Cast<ANeonGameMode>(A->GetWorld()->GetAuthGameMode()) : nullptr;
    }
}

ANeonWalker::ANeonWalker()
{
    bUseControllerRotationYaw=false;
    GetCharacterMovement()->bOrientRotationToMovement=true;
    GetCharacterMovement()->RotationRate=FRotator(0,540,0);
    GetCharacterMovement()->MaxWalkSpeed=650;
    Arm=CreateDefaultSubobject<USpringArmComponent>(TEXT("ThirdPersonArm"));
    Arm->SetupAttachment(RootComponent); Arm->TargetArmLength=340;
    Arm->SocketOffset=FVector(0,45,65); Arm->bUsePawnControlRotation=true;
    Arm->bEnableCameraLag=true; Arm->CameraLagSpeed=12;
    Camera=CreateDefaultSubobject<UCameraComponent>(TEXT("Camera")); Camera->SetupAttachment(Arm);
    Camera->bUsePawnControlRotation=false;
    Body=CreateDefaultSubobject<UStaticMeshComponent>(TEXT("PrototypeBody")); Body->SetupAttachment(RootComponent);
    static ConstructorHelpers::FObjectFinder<UStaticMesh> Sphere(TEXT("/Engine/BasicShapes/Sphere.Sphere"));
    if(Sphere.Succeeded()) Body->SetStaticMesh(Sphere.Object);
    Body->SetRelativeScale3D(FVector(.65,.65,1.7)); Body->SetCollisionEnabled(ECollisionEnabled::NoCollision);
}
void ANeonWalker::SetupPlayerInputComponent(UInputComponent* Input)
{
    Super::SetupPlayerInputComponent(Input);
    Input->BindAxis("MoveForward",this,&ANeonWalker::Forward);
    Input->BindAxis("MoveRight",this,&ANeonWalker::Right);
    Input->BindAxis("Turn",this,&ANeonWalker::Turn);
    Input->BindAxis("LookUp",this,&ANeonWalker::Look);
    Input->BindAction("Jump",IE_Pressed,this,&ACharacter::Jump);
    Input->BindAction("Jump",IE_Released,this,&ACharacter::StopJumping);
    Input->BindAction("Interact",IE_Pressed,this,&ANeonWalker::Interact);
    Input->BindAction("Range",IE_Pressed,this,&ANeonWalker::Range);
    Input->BindAction("Fire",IE_Pressed,this,&ANeonWalker::Fire);
    Input->BindAction("Kit1",IE_Pressed,this,&ANeonWalker::Kit1);
    Input->BindAction("Kit2",IE_Pressed,this,&ANeonWalker::Kit2);
    Input->BindAction("Kit3",IE_Pressed,this,&ANeonWalker::Kit3);
}
void ANeonWalker::Forward(float V)
{
    if(Controller) AddMovementInput(FRotationMatrix(FRotator(0,Controller->GetControlRotation().Yaw,0)).GetUnitAxis(EAxis::X),V);
}
void ANeonWalker::Right(float V)
{
    if(Controller) AddMovementInput(FRotationMatrix(FRotator(0,Controller->GetControlRotation().Yaw,0)).GetUnitAxis(EAxis::Y),V);
}
void ANeonWalker::Turn(float V){ AddControllerYawInput(V); }
void ANeonWalker::Look(float V){ AddControllerPitchInput(V); }
void ANeonWalker::Interact()
{
    ANeonCar* Nearest=nullptr;float Best=400;
    for(TActorIterator<ANeonCar> It(GetWorld());It;++It)
    {
        const float D=FVector::Dist(GetActorLocation(),It->GetActorLocation());
        if(!It->IsOccupied() && D<Best){Nearest=*It;Best=D;}
    }
    if(Nearest) Nearest->Enter(this);
}
void ANeonWalker::Range(){ if(auto* M=Mode(this)) M->StartRange(this); }
void ANeonWalker::Fire(){ if(auto* M=Mode(this)) M->FireRange(this); }
void ANeonWalker::Kit1(){ if(auto* M=Mode(this)) M->SetKit(0); }
void ANeonWalker::Kit2(){ if(auto* M=Mode(this)) M->SetKit(1); }
void ANeonWalker::Kit3(){ if(auto* M=Mode(this)) M->SetKit(2); }

ANeonCar::ANeonCar()
{
    PrimaryActorTick.bCanEverTick=true;
    Collision=CreateDefaultSubobject<UBoxComponent>(TEXT("ChassisCollision"));
    Collision->InitBoxExtent(FVector(205,95,55)); Collision->SetCollisionProfileName(TEXT("BlockAllDynamic")); SetRootComponent(Collision);
    Body=CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Chassis"));
    Body->SetupAttachment(Collision); Body->SetRelativeLocation(FVector(0,0,8)); Body->SetRelativeScale3D(FVector(4,1.8,.65));
    Body->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    static ConstructorHelpers::FObjectFinder<UStaticMesh> Cube(TEXT("/Engine/BasicShapes/Cube.Cube"));
    static ConstructorHelpers::FObjectFinder<UStaticMesh> Sphere(TEXT("/Engine/BasicShapes/Sphere.Sphere"));
    static ConstructorHelpers::FObjectFinder<UStaticMesh> Cylinder(TEXT("/Engine/BasicShapes/Cylinder.Cylinder"));
    if(Cube.Succeeded())Body->SetStaticMesh(Cube.Object);
    auto* Cabin=CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Cabin")); Cabin->SetupAttachment(Collision);
    if(Sphere.Succeeded())Cabin->SetStaticMesh(Sphere.Object);
    Cabin->SetRelativeLocation(FVector(-25,0,48)); Cabin->SetRelativeScale3D(FVector(1.95,1.55,.65));
    Cabin->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    for(int32 I=0;I<4;++I)
    {
        auto* Wheel=CreateDefaultSubobject<UStaticMeshComponent>(*FString::Printf(TEXT("Wheel%d"),I));
        Wheel->SetupAttachment(Collision); if(Cylinder.Succeeded())Wheel->SetStaticMesh(Cylinder.Object);
        Wheel->SetRelativeLocation(FVector(I<2?135:-135,I%2?95:-95,-24));
        Wheel->SetRelativeRotation(FRotator(0,0,90)); Wheel->SetRelativeScale3D(FVector(.7,.7,.32));
        Wheel->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    }
    Arm=CreateDefaultSubobject<USpringArmComponent>(TEXT("ChaseArm")); Arm->SetupAttachment(Collision);
    Arm->TargetArmLength=650; Arm->SetRelativeRotation(FRotator(-14,0,0)); Arm->SocketOffset=FVector(0,0,120);
    Arm->bEnableCameraLag=true; Arm->CameraLagSpeed=8; Arm->bEnableCameraRotationLag=true;
    Camera=CreateDefaultSubobject<UCameraComponent>(TEXT("ChaseCamera")); Camera->SetupAttachment(Arm);
}
void ANeonCar::Enter(ANeonWalker* Walker)
{
    if(!Walker || Driver || !Walker->GetController())return;
    auto* PC=Cast<APlayerController>(Walker->GetController()); if(!PC)return;
    Driver=Walker; Throttle=Steer=Speed=0;
    Walker->GetCharacterMovement()->DisableMovement(); Walker->SetActorEnableCollision(false); Walker->SetActorHiddenInGame(true);
    PC->Possess(this); Tint(Body,FLinearColor(.025,.55,.42));
}
void ANeonCar::Exit()
{
    if(!Driver || FMath::Abs(Speed)>120)return;
    auto* PC=Cast<APlayerController>(GetController());if(!PC)return;
    const FVector Out=GetActorLocation()+GetActorRightVector()*220+FVector(0,0,90);
    FCollisionQueryParams Params; Params.AddIgnoredActor(this); Params.AddIgnoredActor(Driver);
    if(GetWorld()->OverlapBlockingTestByChannel(Out,FQuat::Identity,ECC_Pawn,FCollisionShape::MakeCapsule(42,96),Params))return;
    ANeonWalker* Walker=Driver;Driver=nullptr;Speed=Steer=Throttle=0;
    Walker->SetActorLocationAndRotation(Out,FRotator(0,GetActorRotation().Yaw,0),false,nullptr,ETeleportType::TeleportPhysics);
    Walker->SetActorHiddenInGame(false); Walker->SetActorEnableCollision(true);
    PC->Possess(Walker); Walker->GetCharacterMovement()->SetMovementMode(MOVE_Walking);
}
void ANeonCar::SetupPlayerInputComponent(UInputComponent* Input)
{
    Super::SetupPlayerInputComponent(Input);
    Input->BindAxis("MoveForward",this,&ANeonCar::SetThrottle);
    Input->BindAxis("MoveRight",this,&ANeonCar::SetSteer);
    Input->BindAction("Interact",IE_Pressed,this,&ANeonCar::Exit);
}
void ANeonCar::Tick(float Dt)
{
    Super::Tick(Dt); if(!Driver)return;
    Speed=FMath::FInterpTo(Speed,Throttle*(Throttle<0?850.f:2400.f),Dt,Throttle==0?2.2f:1.4f);
    FRotator Rotation=GetActorRotation(); Rotation.Yaw+=Steer*FMath::Clamp(Speed/650.f,-1.f,1.f)*Dt*85;
    SetActorRotation(Rotation);
    FHitResult Hit; AddActorWorldOffset(GetActorForwardVector()*Speed*Dt,true,&Hit);
    if(Hit.bBlockingHit)Speed*=.15f;
}

ANeonTarget::ANeonTarget()
{
    Mesh=CreateDefaultSubobject<UStaticMeshComponent>(TEXT("ArcadeOrb")); SetRootComponent(Mesh);
    static ConstructorHelpers::FObjectFinder<UStaticMesh> Sphere(TEXT("/Engine/BasicShapes/Sphere.Sphere"));
    if(Sphere.Succeeded())Mesh->SetStaticMesh(Sphere.Object);
    Mesh->SetRelativeScale3D(FVector(.9,1.3,1.3)); Mesh->SetCollisionEnabled(ECollisionEnabled::QueryOnly);
    Mesh->SetCollisionResponseToAllChannels(ECR_Ignore); Mesh->SetCollisionResponseToChannel(ECC_Visibility,ECR_Block);
}
bool ANeonTarget::ActivateHit()
{
    if(!bAvailable)return false; bAvailable=false;SetActorHiddenInGame(true);SetActorEnableCollision(false);
    GetWorldTimerManager().SetTimer(RestoreTimer,this,&ANeonTarget::Restore,.65f,false);return true;
}
void ANeonTarget::Restore()
{
    GetWorldTimerManager().ClearTimer(RestoreTimer);bAvailable=true;SetActorHiddenInGame(false);SetActorEnableCollision(true);Tint(Mesh,FLinearColor(.1,.85,.9));
}

ANeonGameMode::ANeonGameMode()
{
    DefaultPawnClass=ANeonWalker::StaticClass(); HUDClass=ANeonHUD::StaticClass(); PrimaryActorTick.bCanEverTick=true;
}
AActor* ANeonGameMode::ChoosePlayerStart_Implementation(AController* Player)
{
    if(AActor* Existing=Super::ChoosePlayerStart_Implementation(Player))return Existing;
    return GetWorld()->SpawnActor<APlayerStart>(FVector(0,0,110),FRotator::ZeroRotator);
}
void ANeonGameMode::StartPlay()
{
    BuildDistrict();Super::StartPlay();
}
bool ANeonGameMode::InRange(const FVector& P) const
{
    return P.X>=1850 && P.X<=3850 && P.Y>=1150 && P.Y<=2850;
}
FString ANeonGameMode::KitName() const
{
    static const TCHAR* Names[]={TEXT("PULSE"),TEXT("NOVA"),TEXT("PRISM")};return Names[FMath::Clamp(Kit,0,2)];
}
void ANeonGameMode::SetKit(int32 I){Kit=FMath::Clamp(I,0,2);}
void ANeonGameMode::StartRange(ANeonWalker* Walker)
{
    if(!Walker || !InRange(Walker->GetActorLocation())){Message=TEXT("Visit the arcade hall northeast of spawn (X 2400, Y 2000).");return;}
    if(bRound)return;
    Score=Hits=Attempts=0;Remaining=30;LastPulse=-100;bRound=true;Message=TEXT("Hit glowing orbs! 1/2/3: blaster | LMB: pulse");
    for(TActorIterator<ANeonTarget> It(GetWorld());It;++It)It->Restore();
}
void ANeonGameMode::FireRange(ANeonWalker* Walker)
{
    if(!bRound || !Walker || !InRange(Walker->GetActorLocation()))return;
    auto* PC=Cast<APlayerController>(Walker->GetController());if(!PC)return;
    const float Now=GetWorld()->GetTimeSeconds();const float Cooldowns[]={.34f,.55f,.24f};const int32 Bonuses[]={10,15,8};
    if(Now-LastPulse<Cooldowns[Kit])return; LastPulse=Now;++Attempts;
    FVector Eye;FRotator Aim;PC->GetPlayerViewPoint(Eye,Aim);
    FCollisionQueryParams Q;Q.AddIgnoredActor(Walker);FHitResult Hit;
    if(GetWorld()->LineTraceSingleByChannel(Hit,Eye,Eye+Aim.Vector()*6000,ECC_Visibility,Q))
        if(auto* Target=Cast<ANeonTarget>(Hit.GetActor());Target && Target->ActivateHit())
        {Score+=Bonuses[Kit];++Hits;Message=TEXT("HIT!");return;}
    Message=TEXT("MISS");
}
void ANeonGameMode::Tick(float Dt)
{
    Super::Tick(Dt);
    if(bRound)
    {
        Remaining=FMath::Max(0.f,Remaining-Dt);
        if(Remaining<=0)
        {
            bRound=false;const int32 Reward=FMath::Min(600,Score*2);Credits+=Reward;
            Message=FString::Printf(TEXT("Round complete: %d/%d hits. +$%d"),Hits,Attempts,Reward);
        }
    }
}
void ANeonGameMode::BuildDistrict()
{
    if(bBuilt)return;bBuilt=true;
    UWorld* W=GetWorld();
    UStaticMesh* Cube=LoadObject<UStaticMesh>(nullptr,TEXT("/Engine/BasicShapes/Cube.Cube"));
    if(!Cube)return;
    FActorSpawnParameters Spawn;Spawn.SpawnCollisionHandlingOverride=ESpawnActorCollisionHandlingMethod::AlwaysSpawn;
    auto Block=[&](FVector P,FVector Scale,FLinearColor C,bool Collide=true)
    {
        auto* A=W->SpawnActor<AStaticMeshActor>(P,FRotator::ZeroRotator,Spawn);if(!A)return;
        auto* Mesh=A->GetStaticMeshComponent();Mesh->SetMobility(EComponentMobility::Movable);Mesh->SetStaticMesh(Cube);
        A->SetActorScale3D(Scale);Mesh->SetCollisionProfileName(Collide?TEXT("BlockAll"):TEXT("NoCollision"));Tint(Mesh,C);
    };
    auto Light=[&](FVector P,FLinearColor C,float Power)
    {
        if(auto* L=W->SpawnActor<APointLight>(P,FRotator::ZeroRotator,Spawn))
        {auto* Comp=L->GetPointLightComponent();Comp->SetMobility(EComponentMobility::Movable);Comp->SetLightColor(C);Comp->SetIntensity(Power);Comp->SetAttenuationRadius(1700);}
    };
    Block(FVector(4500,0,-70),FVector(120,100,1),FLinearColor(.035,.045,.065));
    Block(FVector(4500,0,-9),FVector(110,15,.15),FLinearColor(.075,.085,.11));
    Block(FVector(2200,1400,-5),FVector(12,34,.10),FLinearColor(.09,.11,.14),false);
    for(int I=-1;I<10;++I)
    {
        const float X=I*1000.f;
        Block(FVector(X,0,2),FVector(3.8,.1,.025),FLinearColor(.9,.65,.16),false);
        for(int Side : {-1,1})
        {
            Block(FVector(X,Side*810,10),FVector(10,1.5,.20),FLinearColor(.22,.25,.3));
            Block(FVector(X+260,Side*840,235),FVector(.09,.09,4.7),FLinearColor(.18,.22,.28));
            Light(FVector(X+260,Side*840,465),Side>0?FLinearColor(.25,.8,1):FLinearColor(1,.55,.22),3200);
            if(Side>0 && I>=1 && I<=5)continue;
            const float Height=8+(I+9)%4*4;
            Block(FVector(X,Side*1750,Height*50),FVector(8,12,Height),FLinearColor(.16,.23,.32));
            for(int F=1;F<Height;F+=2)for(int J=-2;J<=2;++J)
                Block(FVector(X+J*145,Side*1148,F*100),FVector(.85,.06,.65),((J+F)%3)?FLinearColor(.45,.7,.8):FLinearColor(.85,.57,.25),false);
        }
    }
    // Arcade hall: the only place where the virtual blasters can score.
    Block(FVector(3650,2000,5),FVector(36,19,.15),FLinearColor(.10,.15,.19));
    Block(FVector(3650,1050,245),FVector(36,.3,4.9),FLinearColor(.16,.22,.32));
    Block(FVector(3650,2950,245),FVector(36,.3,4.9),FLinearColor(.16,.22,.32));
    Block(FVector(5350,2000,245),FVector(.3,19,4.9),FLinearColor(.16,.22,.32));
    for(int I=0;I<4;++I)Light(FVector(2200+I*850,2000,380),I%2?FLinearColor(.5,.2,1):FLinearColor(.2,1,.85),4500);
    for(int I=0;I<6;++I)
        if(auto* Target=W->SpawnActor<ANeonTarget>(FVector(5050,1500+(I%3)*500,140+(I/3)*180),FRotator::ZeroRotator,Spawn))Target->Restore();
    if(auto* Sign=W->SpawnActor<ATextRenderActor>(FVector(2200,2000,400),FRotator(0,180,0),Spawn))
    {
        auto* Text=Sign->GetTextRender();Text->SetText(FText::FromString(TEXT("NEON ARCADE | F")));Text->SetWorldSize(105);Text->SetHorizontalAlignment(EHTA_Center);Text->SetTextRenderColor(FColor(90,255,215));
    }
    W->SpawnActor<ANeonCar>(FVector(430,0,60),FRotator::ZeroRotator,Spawn);
    W->SpawnActor<ANeonCar>(FVector(950,-380,60),FRotator::ZeroRotator,Spawn);
    if(auto* Sun=W->SpawnActor<ADirectionalLight>(FVector(0,0,1500),FRotator(-27,-35,0),Spawn))
    {Sun->GetLightComponent()->SetMobility(EComponentMobility::Movable);Sun->GetLightComponent()->SetIntensity(2.f);Sun->GetLightComponent()->SetLightColor(FLinearColor(.65,.78,1));}
    W->SpawnActor<ASkyAtmosphere>(FVector::ZeroVector,FRotator::ZeroRotator,Spawn);
    if(auto* Sky=W->SpawnActor<ASkyLight>(FVector::ZeroVector,FRotator::ZeroRotator,Spawn))
    {Sky->GetLightComponent()->SetMobility(EComponentMobility::Movable);Sky->GetLightComponent()->SetIntensity(.7f);Sky->GetLightComponent()->RecaptureSky();}
}
void ANeonHUD::DrawHUD()
{
    Super::DrawHUD();if(!Canvas)return;
    const auto* M=Mode(this); if(!M)return;
    const float W=Canvas->ClipX,H=Canvas->ClipY;const FLinearColor Mint(.35,1,.85),White(.9,.95,1);
    DrawText(TEXT("NEON CITY 7.0  |  UNREAL PC PROTOTYPE"),Mint,25,22,nullptr,1.5f);
    DrawText(FString::Printf(TEXT("$%d   |   %s   |   %d pts   |   %.0f s"),M->Credits,*M->KitName(),M->Score,M->Remaining),White,25,55,nullptr,1.2f);
    DrawText(M->Message,White,25,83,nullptr,1.05f);
    DrawText(TEXT("WASD: move/drive   E: enter/exit car   F: range   1/2/3: kit   LMB: pulse"),White,25,H-40,nullptr,1.0f);
    if(M->bRound){DrawLine(W*.5f-9,H*.5f,W*.5f+9,H*.5f,Mint,2);DrawLine(W*.5f,H*.5f-9,W*.5f,H*.5f+9,Mint,2);}
}
