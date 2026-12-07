#import <React/RCTBridgeModule.h>
#import <StoreKit/StoreKit.h>

@interface TIHStorefront : NSObject <RCTBridgeModule>
@end

@implementation TIHStorefront
RCT_EXPORT_MODULE()
+ (BOOL)requiresMainQueueSetup { return NO; }
RCT_EXPORT_METHOD(country:(RCTPromiseResolveBlock)resolve rejecter:(RCTPromiseRejectBlock)reject)
{
  dispatch_async(dispatch_get_main_queue(), ^{
    resolve([SKPaymentQueue defaultQueue].storefront.countryCode ?: [NSNull null]);
  });
}
@end
