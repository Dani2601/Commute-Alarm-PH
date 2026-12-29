#import <React/RCTBridgeModule.h>
#import <React/RCTEventEmitter.h>

@interface RCT_EXTERN_MODULE(ParaPoLocation, RCTEventEmitter)
RCT_EXTERN_METHOD(start:(NSString *)token config:(NSString *)config)
RCT_EXTERN_METHOD(clear)
RCT_EXTERN_METHOD(recovery:(RCTPromiseResolveBlock)resolve rejecter:(RCTPromiseRejectBlock)reject)
RCT_EXTERN_METHOD(stop:(NSString *)token)
@end
