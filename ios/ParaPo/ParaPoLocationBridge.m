#import <React/RCTBridgeModule.h>
#import <React/RCTEventEmitter.h>

@interface RCT_EXTERN_MODULE(ParaPoLocation, RCTEventEmitter)
RCT_EXTERN_METHOD(start:(NSString *)token config:(NSString *)config)
RCT_EXTERN_METHOD(locateOnce:(RCTPromiseResolveBlock)resolve rejecter:(RCTPromiseRejectBlock)reject)
RCT_EXTERN_METHOD(cancelLookup)
RCT_EXTERN_METHOD(clear)
RCT_EXTERN_METHOD(recovery:(RCTPromiseResolveBlock)resolve rejecter:(RCTPromiseRejectBlock)reject)
RCT_EXTERN_METHOD(stop:(NSString *)token)
RCT_EXTERN_METHOD(previewSound:(NSString *)sound)
RCT_EXTERN_METHOD(readiness:(RCTPromiseResolveBlock)resolve rejecter:(RCTPromiseRejectBlock)reject)
@end
